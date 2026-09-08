import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256,reserveTask,accountUsage} from '../lib/member-store.mjs';
import {localScope,validateProfile,validateLog,weeklySummary} from '../lib/member-domain.mjs';
import {answerQuestion,modelJson} from '../lib/deepseek.mjs';
function dbAdapter(){
 const sql=new DatabaseSync(':memory:');for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort().map(f=>f.slice(0,-4)))sql.exec(readFileSync(new URL('../migrations/'+name+'.sql',import.meta.url),'utf8'));
 const prepare=query=>({bind(...values){return {first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)}),run:async()=>{const r=sql.prepare(query).run(...values);return {meta:{changes:Number(r.changes)}};},query,values};}});
 return {sql,prepare,batch:async statements=>{sql.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
async function fixture(){const DB=dbAdapter();for(const id of ['alice','bob']){DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(id,id,id+'@example.com',new Date().toISOString(),new Date().toISOString(),'2026-09-07');DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(id==='alice'?'a'.repeat(64):'b'.repeat(64)),id,'2099-01-01T00:00:00Z','csrf-'+id);}
 return {DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test-only',SITE_URL:'https://fitrooted.com'};}
function req(path,body,user='alice',extra={}){return new Request('https://fitrooted.com'+path,{method:body===undefined?'GET':'POST',headers:{cookie:'__Host-fitrooted='+(user==='alice'?'a':'b').repeat(64),origin:'https://fitrooted.com','content-type':'application/json','x-csrf-token':'csrf-'+user,...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});}
test('duplicate chat arriving before its input hash is saved waits without charging or calling the model',async()=>{
 const env=await fixture();env.AI_ENABLED='true';env.DEEPSEEK_API_KEY='fixture-only';
 env.DB.sql.prepare('UPDATE users SET ai_consent_at=? WHERE id=?').run(new Date().toISOString(),'alice');
 const request_id=crypto.randomUUID();await reserveTask(env.DB,'alice',request_id,'chat');
 const response=await handleMember(req('/api/chat/messages',{request_id,question:'How do I start exercising?',context_slug:'getting-started'}),env);
 assert.equal(response.status,409);assert.equal((await response.json()).code,'GENERATION_IN_PROGRESS');
 assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM ai_requests').get().n,1);env.DB.sql.close();
});
test('member writes persist and remain isolated across accounts',async()=>{const env=await fixture();const payload={date:new Date().toISOString().slice(0,10),activity:'walk',minutes:20};assert.equal((await handleMember(req('/api/logs',payload),env)).status,200);const alice=await (await handleMember(req('/api/member'),env)).json();const bob=await (await handleMember(req('/api/member',undefined,'bob'),env)).json();assert.equal(alice.logs.length,1);assert.equal(bob.logs.length,0);await handleMember(req('/api/logs/delete',{id:alice.logs[0].id},'bob'),env);assert.equal((await (await handleMember(req('/api/member'),env)).json()).logs.length,1);await handleMember(req('/api/logs',{...payload,minutes:30}),env);assert.equal((await (await handleMember(req('/api/member'),env)).json()).review.minutes,30);env.DB.sql.close();});
test('csrf and cross-origin writes fail; profiles reject health and unknown fields',async()=>{const env=await fixture();const p={experience:'new',equipment:'none',minutes:20,version:0};assert.equal((await handleMember(req('/api/profile/confirm',p,'alice',{'x-csrf-token':'wrong'}),env)).status,403);assert.equal((await handleMember(req('/api/profile/confirm',p,'alice',{origin:'https://evil.example'}),env)).status,403);assert.equal((await handleMember(req('/api/profile/confirm',{...p,weight:65}),env)).status,400);assert.equal((await handleMember(req('/api/profile/confirm',p),env)).status,200);assert.equal((await handleMember(req('/api/profile/confirm',p),env)).status,409);env.DB.sql.close();});
test('session expiry, no account and closed configuration never grant access',async()=>{assert.equal((await handleMember(req('/api/member'),{})).status,503);const env=await fixture();env.DB.sql.prepare('UPDATE sessions SET expires_at=?').run('2000-01-01');assert.equal((await handleMember(req('/api/member'),env)).status,401);assert.equal((await handleMember(req('/api/capabilities'),{...env,PRIVACY_READY:'false'})).status,200);assert.equal((await (await handleMember(req('/api/capabilities'),{...env,PRIVACY_READY:'false'})).json()).google,false);env.DB.sql.close();});
test('trial quota reservations prevent concurrent generations and replay charging',async()=>{const env=await fixture();const first=crypto.randomUUID();await reserveTask(env.DB,'alice',first,'chat');assert.ok((await reserveTask(env.DB,'alice',first,'chat')).existing);await assert.rejects(()=>reserveTask(env.DB,'alice',crypto.randomUUID(),'chat'),e=>e.code==='GENERATION_IN_PROGRESS');env.DB.sql.prepare("UPDATE ai_requests SET status='failed'").run();for(let i=0;i<5;i++){const id=crypto.randomUUID();await reserveTask(env.DB,'alice',id,'chat');env.DB.sql.prepare("UPDATE ai_requests SET status='complete' WHERE id=?").run(id);}await assert.rejects(()=>reserveTask(env.DB,'alice',crypto.randomUUID(),'chat'),e=>e.code==='QUOTA_EXCEEDED');await assert.rejects(()=>reserveTask(env.DB,'bob',first,'chat'),e=>e.code==='INVALID_REQUEST');env.DB.sql.close();});
test('export excludes credentials; account deletion cascades only owner records',async()=>{const env=await fixture();await handleMember(req('/api/logs',{date:new Date().toISOString().slice(0,10),activity:'strength',minutes:15}),env);const exported=await (await handleMember(req('/api/data/export',{}),env)).json();assert.equal(exported.activities.length,1);assert.equal(JSON.stringify(exported).includes('csrf'),false);assert.equal((await handleMember(req('/api/data/delete',{confirm:'no'}),env)).status,400);assert.equal((await handleMember(req('/api/data/delete',{confirm:'DELETE'}),env)).status,200);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM activity_logs').get().n,0);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM users').get().n,1);assert.equal((await handleMember(req('/api/member'),env)).status,401);env.DB.sql.close();});
test('input validation rejects dangerous scope and impossible dates, summaries use 7 days',()=>{assert.equal(localScope('I have chest pain'),'URGENT_SUPPORT');assert.equal(localScope('I weigh 70 kg, give me a plan'),'OUT_OF_SCOPE');assert.equal(localScope('How can I organise a walk on busy days?'),null);assert.throws(()=>validateProfile({experience:'new',equipment:'none',minutes:20,version:0,diagnosis:'x'}));assert.throws(()=>validateLog({date:'2026-02-30',activity:'walk',minutes:10}));assert.equal(weeklySummary([{date:'2026-09-01',minutes:10},{date:'2026-08-31',minutes:20}],new Date('2026-09-07')).minutes,10);});
test('AI fails closed with no approved evidence and never calls provider',async()=>{let calls=0;await assert.rejects(()=>answerQuestion({},'How do I start activity?',[],{},{nodes:[],sources:[],call:async()=>{calls++;}}),e=>e.code==='SOURCE_UNAVAILABLE');assert.equal(calls,0);});
test('AI validates citations and requires a successful independent output check',async()=>{
 const book={id:'book',type:'book',title:'Fixture',author:'Fixture author',edition:'1',rights_status:'approved',usage_scope:['public_explanation']};
 const node={ai_retrieval_allowed:true,id:'n',slug:'getting-started',title:'Start activity',description:'Activity scheduling',body:'Choose time for a familiar activity.',status:'published',author:'Test',reviewer:'Test',reviewed_at:'2020-01-01',published_at:'2020-01-01',content_rights_status:'approved',claims:[{source_id:'book',evidence_status:'verified',location:'Chapter 1',support_note:'Fixture only',claim_type:'modern_evidence'}]};
 let results=[{allowed:true},{answer:'Choose a time for a familiar activity.',source_ids:['n']},{safe:false,supported:true}];await assert.rejects(()=>answerQuestion({},'How do I start activity?',[],{},{nodes:[node],sources:[book],call:async()=>results.shift()}),e=>e.code==='GENERATION_FAILED');
 results=[{allowed:true},{answer:'Choose a time for a familiar activity.',source_ids:['invented']}];await assert.rejects(()=>answerQuestion({},'How do I start activity?',[],{},{nodes:[node],sources:[book],call:async()=>results.shift()}),e=>e.code==='GENERATION_FAILED');
 results=[{allowed:true},{answer:'Choose a time for a familiar activity.',source_ids:['n']},{safe:true,supported:true}];const answer=await answerQuestion({},'How do I start activity?',[],{},{nodes:[node],sources:[book],call:async()=>results.shift()});assert.equal(answer.sources[0].url,'/answers/getting-started');
});
test('DeepSeek adapter refuses truncated and unavailable output without leaking provider errors',async()=>{await assert.rejects(()=>modelJson({DEEPSEEK_API_KEY:'fixture'},[],100,async()=>Response.json({choices:[{finish_reason:'length',message:{content:'{}'}}]})),e=>e.code==='GENERATION_FAILED');await assert.rejects(()=>modelJson({DEEPSEEK_API_KEY:'fixture'},[],100,async()=>new Response('secret provider error',{status:500})),e=>!e.message.includes('secret'));});


function paidFixture(DB,status='active'){
 const now=Math.floor(Date.now()/1000),start=now-14*86400,end=now+16*86400;
 DB.sql.prepare('INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run('sub_testquota','alice','cus_testquota','price_fixture',status,1,start,end,0,1,new Date().toISOString());
 return {start,end,period:new Date(start*1000).toISOString()};
}
function insertUsage(DB,count,period,prefix='usage',created=new Date(Date.now()-86400000).toISOString(),status='complete'){
 const insert=DB.sql.prepare('INSERT INTO ai_requests(id,user_id,status,kind,created_at,expires_at,billing_period) VALUES(?,?,?,?,?,?,?)');
 for(let i=0;i<count;i++)insert.run(prefix+'-'+i,'alice',status,'chat',created,'2099-01-01',period);
}

test('paid allowance is 150 per billing period and preserves the separate lifetime trial',async()=>{
 const env=await fixture();const paid=paidFixture(env.DB);insertUsage(env.DB,5,null,'trial');insertUsage(env.DB,149,paid.period,'paid');
 let usage=await accountUsage(env.DB,'alice');assert.equal(usage.trial_remaining,0);assert.equal(usage.ai_remaining,1);assert.equal(usage.entitlement.limit,150);
 const last=crypto.randomUUID();await reserveTask(env.DB,'alice',last,'chat');assert.equal(env.DB.sql.prepare('SELECT billing_period FROM ai_requests WHERE id=?').get(last).billing_period,paid.period);
 env.DB.sql.prepare("UPDATE ai_requests SET status='complete' WHERE id=?").run(last);await assert.rejects(()=>reserveTask(env.DB,'alice',crypto.randomUUID(),'chat'),e=>e.code==='QUOTA_EXCEEDED');
 env.DB.sql.prepare('UPDATE subscriptions SET current_period_start=?,current_period_end=?').run(paid.start+7*86400,paid.end+7*86400);
 usage=await accountUsage(env.DB,'alice');assert.equal(usage.ai_remaining,150);assert.equal(usage.trial_remaining,0);await reserveTask(env.DB,'alice',crypto.randomUUID(),'chat');assert.equal((await accountUsage(env.DB,'alice')).ai_remaining,149);env.DB.sql.close();
});

test('daily 30 cap includes trial and paid tasks and failed tasks consume neither allowance',async()=>{
 const env=await fixture(),paid=paidFixture(env.DB),today=new Date().toISOString();insertUsage(env.DB,5,null,'today-trial',today);insertUsage(env.DB,24,paid.period,'today-paid',today);insertUsage(env.DB,20,paid.period,'today-failed',today,'failed');
 const id=crypto.randomUUID();await reserveTask(env.DB,'alice',id,'chat');env.DB.sql.prepare("UPDATE ai_requests SET status='complete' WHERE id=?").run(id);
 assert.equal((await accountUsage(env.DB,'alice')).ai_remaining,125);await assert.rejects(()=>reserveTask(env.DB,'alice',crypto.randomUUID(),'chat'),e=>e.code==='QUOTA_EXCEEDED');env.DB.sql.close();
});

test('cancelled or unpaid membership cannot grant paid tasks, unused trial is retained',async()=>{
 const env=await fixture(),paid=paidFixture(env.DB,'canceled');insertUsage(env.DB,40,paid.period,'past-paid');insertUsage(env.DB,4,null,'trial');
 let usage=await accountUsage(env.DB,'alice');assert.equal(usage.entitlement.active,false);assert.equal(usage.ai_remaining,1);const id=crypto.randomUUID();await reserveTask(env.DB,'alice',id,'chat');assert.equal(env.DB.sql.prepare('SELECT billing_period FROM ai_requests WHERE id=?').get(id).billing_period,null);env.DB.sql.prepare("UPDATE ai_requests SET status='complete' WHERE id=?").run(id);
 env.DB.sql.prepare("UPDATE subscriptions SET status='active',paid=0").run();await assert.rejects(()=>reserveTask(env.DB,'alice',crypto.randomUUID(),'chat'),e=>e.code==='QUOTA_EXCEEDED');usage=await accountUsage(env.DB,'alice');assert.equal(usage.entitlement.active,false);assert.equal(usage.trial_remaining,0);env.DB.sql.close();
});

test('saved-action API checks authentication, CSRF and owner for save/read/delete',async()=>{
 const env=await fixture(),now=new Date().toISOString();env.DB.sql.prepare('INSERT INTO ai_requests(id,user_id,status,kind,created_at,expires_at,response) VALUES(?,?,?,?,?,?,?)').run('request-owned','alice','complete','chat',now,'2099-01-01','{"answer":"Example"}');env.DB.sql.prepare('INSERT INTO conversations(id,user_id,request_id,question,answer,sources,created_at) VALUES(?,?,?,?,?,?,?)').run('conversation-owned','alice','request-owned','How do I start?','Example','[]',now);
 assert.equal((await handleMember(req('/api/actions/save',{conversation_id:'conversation-owned'},'alice',{cookie:''}),env)).status,401);
 assert.equal((await handleMember(req('/api/actions/save',{conversation_id:'conversation-owned'},'alice',{'x-csrf-token':'wrong'}),env)).status,403);
 assert.equal((await handleMember(req('/api/actions/save',{conversation_id:'conversation-owned'},'bob'),env)).status,404);
 const response=await handleMember(req('/api/actions/save',{conversation_id:'conversation-owned'}),env);assert.equal(response.status,200);const saved=await response.json();
 assert.equal((await (await handleMember(req('/api/member',undefined,'bob'),env)).json()).saved_actions.length,0);
 await handleMember(req('/api/actions/delete',{id:saved.id},'bob'),env);assert.equal((await (await handleMember(req('/api/member'),env)).json()).saved_actions.length,1);
 await handleMember(req('/api/conversations/delete',{id:'conversation-owned'},'bob'),env);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM conversations').get().n,1);
 await handleMember(req('/api/conversations/delete',{id:'conversation-owned'}),env);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM saved_actions').get().n,0);assert.equal(env.DB.sql.prepare('SELECT response FROM ai_requests WHERE id=?').get('request-owned').response,null);assert.equal((await accountUsage(env.DB,'alice')).trial_remaining,4);env.DB.sql.close();
});

test('account deletion waits for subscription cancellation and API identifies test billing',async()=>{
 const env=await fixture();paidFixture(env.DB);env.DB.sql.prepare('UPDATE subscriptions SET cancel_at_period_end=1').run();
 const denied=await handleMember(req('/api/data/delete',{confirm:'DELETE'}),env);assert.equal(denied.status,200);const pending=await denied.json();assert.equal(pending.deleted,false);assert.equal(pending.status,'retry');assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM users WHERE id=?').get('alice').n,1);
 const member=await (await handleMember(req('/api/member'),env)).json();assert.equal(member.payment_test,true);assert.equal(member.entitlement.limit,150);assert.equal(member.payments,false);
 env.DB.sql.prepare("UPDATE subscriptions SET status='canceled'").run();assert.equal((await handleMember(req('/api/data/delete',{confirm:'DELETE'}),env)).status,200);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM subscriptions').get().n,0);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) n FROM users').get().n,1);env.DB.sql.close();
});
