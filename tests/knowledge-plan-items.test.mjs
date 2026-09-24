import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {listKnowledgePlanItems,writeKnowledgePlanItem} from '../lib/knowledge-plan-items.mjs';
import {membershipBenefits,membershipPlans} from '../lib/membership-offer.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';

function database(){const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));const prepare=query=>({bind:(...values)=>({run:async()=>{const result=sql.prepare(query).run(...values);return {meta:{changes:Number(result.changes)}};},first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})});return {sql,prepare,batch:async statements=>{sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}};}
const editorial={knowledgeNodes,sources};
function addUser(db,id){db.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(id,id,id+'@example.test','2026-09-01','2026-09-01','2026-09-07');}
function addMembership(db,id,status='active'){const now=Math.floor(Date.now()/1000);db.sql.prepare('INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at,plan_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('sub-'+id,id,'cus-'+id,'price_fixture',status,1,now-60,status==='active'?now+3600:now-1,0,1,new Date().toISOString(),'standard');}

test('Knowledge next steps require Membership, remain owner scoped and need explicit confirmation',async()=>{
 const db=database();addUser(db,'alice');addUser(db,'bob');
 await assert.rejects(writeKnowledgePlanItem(db,'alice',{op:'save',article_slug:'strength-and-cardio',action_text:'Review two realistic activity slots.'},editorial),error=>error.code==='MEMBERSHIP_REQUIRED');
 addMembership(db,'alice');const first=await writeKnowledgePlanItem(db,'alice',{op:'save',article_slug:'strength-and-cardio',action_text:'Review two realistic activity slots.'},editorial);assert.equal(first.status,'draft');assert.equal(first.version,1);
 const again=await writeKnowledgePlanItem(db,'alice',{op:'save',article_slug:'strength-and-cardio',action_text:'Review two realistic activity slots.'},editorial);assert.equal(again.id,first.id);assert.equal((await listKnowledgePlanItems(db,'bob',editorial)).length,0);
 const confirmed=await writeKnowledgePlanItem(db,'alice',{op:'confirm',id:first.id,action_text:'Choose two realistic activity slots for next week.',expected_version:1},editorial);assert.equal(confirmed.status,'confirmed');assert.equal(confirmed.version,2);
 await assert.rejects(writeKnowledgePlanItem(db,'alice',{op:'update',id:first.id,action_text:'Use an old browser edit.',expected_version:1},editorial),error=>error.code==='KNOWLEDGE_ACTION_CHANGED');
 db.sql.close();
});

test('expired members retain context and can remove it while withdrawn content is labelled unavailable',async()=>{
 const db=database();addUser(db,'alice');addMembership(db,'alice');const item=await writeKnowledgePlanItem(db,'alice',{op:'save',article_slug:'strength-and-cardio',action_text:'Compare one strength day with one aerobic day.'},editorial);
 db.sql.prepare("UPDATE subscriptions SET status='canceled',current_period_end=? WHERE user_id=?").run(Math.floor(Date.now()/1000)-1,'alice');
 await assert.rejects(writeKnowledgePlanItem(db,'alice',{op:'confirm',id:item.id,action_text:item.action_text,expected_version:1},editorial),error=>error.code==='MEMBERSHIP_REQUIRED');
 const withdrawn={knowledgeNodes,sources:sources.map(source=>source.id==='hhs-2018'?{...source,rights_status:'withdrawn'}:source)},listed=await listKnowledgePlanItems(db,'alice',withdrawn);assert.equal(listed[0].content_status,'unavailable');assert.equal(listed[0].snapshot.title,'How should I combine strength training and cardio?');
 await writeKnowledgePlanItem(db,'alice',{op:'delete',id:item.id,expected_version:1},editorial);assert.equal((await listKnowledgePlanItems(db,'alice',editorial)).length,0);db.sql.close();
});

test('Knowledge context changes advance its revision and stale an existing weekly review',async()=>{
 const db=database();addUser(db,'alice');addMembership(db,'alice');db.sql.prepare('INSERT INTO activity_reviews(id,user_id,from_date,to_date,timezone,result,created_at) VALUES(?,?,?,?,?,?,?)').run('review','alice','2026-09-01','2026-09-07','UTC','{}','2026-09-08');
 const before=db.sql.prepare('SELECT knowledge_plan_revision FROM users WHERE id=?').get('alice');assert.equal(before.knowledge_plan_revision,0);
 await writeKnowledgePlanItem(db,'alice',{op:'save',article_slug:'strength-and-cardio',action_text:'Choose one next step after reading.'},editorial);
 assert.equal(db.sql.prepare('SELECT knowledge_plan_revision FROM users WHERE id=?').get('alice').knowledge_plan_revision,1);assert.equal(db.sql.prepare('SELECT stale FROM activity_reviews WHERE id=?').get('review').stale,1);db.sql.close();
});

test('Standard and Plus sell the same member system and differ only in AI usage volume',()=>{
 const standard=membershipPlans.find(plan=>plan.id==='standard'),plus=membershipPlans.find(plan=>plan.id==='plus');assert.deepEqual(standard.featureIds,plus.featureIds);assert.deepEqual(standard.featureIds,membershipBenefits.map(item=>item.id));assert.equal(standard.taskLimit,150);assert.equal(plus.taskLimit,400);assert.equal(standard.cta,'Choose Standard');assert.equal(plus.cta,'Choose Plus');
 assert.deepEqual(membershipBenefits.map(item=>item.id),['knowledge','coach','plan','review','kits']);
 assert.ok(membershipBenefits.every(item=>item.description&&item.planCopy));
});

test('Knowledge plan API enforces login, origin, CSRF and subscription before owner writes',async()=>{
 const DB=database();addUser(DB,'alice');const token='a'.repeat(64);DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),'alice','2099-01-01','csrf-alice');const env={DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
 const request=(body,headers={})=>new Request('https://fitrooted.com/api/knowledge-plan-items',{method:body?'POST':'GET',headers:{cookie:`__Host-fitrooted=${token}`,'content-type':'application/json',origin:'https://fitrooted.com','x-csrf-token':'csrf-alice',...headers},...(body?{body:JSON.stringify(body)}:{})});
 const input={op:'save',article_slug:'strength-and-cardio',action_text:'Choose one reviewable next step.'};assert.equal((await handleMember(request(null,{cookie:''}),env)).status,401);assert.equal((await handleMember(request(input,{'x-csrf-token':'wrong'}),env)).status,403);assert.equal((await handleMember(request(input),env)).status,403);
 addMembership(DB,'alice');const response=await handleMember(request(input),env);assert.equal(response.status,200);assert.equal((await response.json()).status,'draft');assert.equal((await (await handleMember(request(null),env)).json()).items.length,1);DB.sql.close();
});
