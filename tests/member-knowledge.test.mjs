import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {buildMemberKnowledgeSystem,listKnowledgeProgress,writeKnowledgeProgress} from '../lib/member-knowledge.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';

function database(){const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));return {sql,prepare:query=>({bind:(...values)=>({run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}}),first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})})};}
const editorial={knowledgeNodes,sources};
const user=(db,id='alice')=>{const row={id,adult_confirmed_at:'2026-09-01T00:00:00.000Z'};db.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(id,id,id+'@example.test','2026-09-01',row.adult_confirmed_at,'2026-09-07');return row;};

test('explicit Knowledge progress is owner scoped, idempotent and versioned',async()=>{
 const db=database();user(db);user(db,'bob');
 const first=await writeKnowledgeProgress(db,'alice',{article_slug:'strength-and-cardio',status:'completed'},editorial);
 assert.equal(first.status,'completed');assert.equal(first.version,1);assert.ok(first.completed_at);
 const same=await writeKnowledgeProgress(db,'alice',{article_slug:'strength-and-cardio',status:'completed'},editorial);assert.equal(same.version,1);
 const revisit=await writeKnowledgeProgress(db,'alice',{article_slug:'strength-and-cardio',status:'revisit',expected_version:1},editorial);assert.equal(revisit.version,2);assert.equal(revisit.completed_at,null);
 await assert.rejects(writeKnowledgeProgress(db,'alice',{article_slug:'strength-and-cardio',status:'completed',expected_version:1},editorial),error=>error.code==='KNOWLEDGE_PROGRESS_CHANGED');
 assert.equal((await listKnowledgeProgress(db,'bob')).length,0);db.sql.close();
});

test('member Knowledge system combines recent reading, paths, graph and server-gated deep topics',async()=>{
 const db=database(),alice=user(db);db.sql.prepare('INSERT INTO user_reading_history(user_id,article_slug,updated_at) VALUES(?,?,?)').run('alice','strength-and-cardio','2026-09-21T10:00:00.000Z');
 await writeKnowledgeProgress(db,'alice',{article_slug:'strength-and-cardio',status:'completed'},editorial);
 const trial=await buildMemberKnowledgeSystem(db,alice,editorial,[]);
 assert.equal(trial.viewer_status,'trial');assert.equal(trial.recent[0].slug,'strength-and-cardio');assert.equal(trial.paths.find(path=>path.id==='fat-loss-foundations').completed,1);assert.ok(trial.graph.nodes.length>1);
 const locked=trial.deep_topics.find(item=>item.slug==='realistic-fat-loss');assert.equal(locked.access_state,'locked');
 const now=Math.floor(Date.now()/1000);db.sql.prepare('INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at,plan_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('sub','alice','cus','price_fixture','active',1,now-60,now+3600,0,1,new Date().toISOString(),'standard');
 const member=await buildMemberKnowledgeSystem(db,alice,editorial,[]);assert.equal(member.viewer_status,'member');assert.equal(member.deep_topics.find(item=>item.slug==='realistic-fat-loss').access_state,'full');db.sql.close();
});

test('expired Membership keeps progress but loses complete deep-topic access',async()=>{
 const db=database(),alice=user(db),now=Math.floor(Date.now()/1000);await writeKnowledgeProgress(db,'alice',{article_slug:'realistic-fat-loss',status:'revisit'},editorial);
 db.sql.prepare('INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at,plan_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('old','alice','cus','price_fixture','canceled',1,now-7200,now-3600,0,2,new Date().toISOString(),'standard');
 const system=await buildMemberKnowledgeSystem(db,alice,editorial,[]);assert.equal(system.viewer_status,'expired');assert.equal(system.progress[0].status,'revisit');assert.equal(system.deep_topics[0].access_state,'locked');db.sql.close();
});

test('Knowledge progress API requires login, same-origin CSRF and preserves ownership',async()=>{
 const DB=database(),token='a'.repeat(64),alice=user(DB),bob=user(DB,'bob');
 DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),alice.id,'2099-01-01T00:00:00.000Z','csrf-alice');
 const env={DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
 const request=(body,headers={})=>new Request('https://fitrooted.com/api/knowledge-progress',{method:body?'POST':'GET',headers:{cookie:`__Host-fitrooted=${token}`,'content-type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
 assert.equal((await handleMember(request(null,{cookie:''}),env)).status,401);
 assert.equal((await handleMember(request({article_slug:'balanced-meals',status:'completed'},{origin:'https://fitrooted.com','x-csrf-token':'wrong'}),env)).status,403);
 const response=await handleMember(request({article_slug:'balanced-meals',status:'completed'},{origin:'https://fitrooted.com','x-csrf-token':'csrf-alice'}),env);assert.equal(response.status,200);
 assert.equal((await listKnowledgeProgress(DB,alice.id)).length,1);assert.equal((await listKnowledgeProgress(DB,bob.id)).length,0);DB.sql.close();
});
