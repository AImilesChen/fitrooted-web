import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {listKnowledgeSaves,writeKnowledgeSave,deleteKnowledgeSave,resolveKnowledgeItem} from '../lib/knowledge-saves.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';

function database(){const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));const prepare=query=>({bind:(...values)=>({run:async()=>{const result=sql.prepare(query).run(...values);return {meta:{changes:Number(result.changes)}};},first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})});return {sql,prepare,batch:async statements=>{sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}};}
const editorial={knowledgeNodes,sources};
test('answers and all seven knowledge card types resolve only through published source-backed content',()=>{
 assert.equal(resolveKnowledgeItem('answer','strength-and-cardio',editorial)?.title,'How should I combine strength training and cardio?');
 const types=new Set(['restart-smaller','hhs-adult-activity','two-weekly-checks','two-days-question','strength-cardio-compare','two-days-myth','beginner-strength-path'].map(id=>resolveKnowledgeItem('card',id,editorial)?.card_type));
 assert.deepEqual([...types].sort(),['action','compare','key_idea','myth','path','question','source']);assert.equal(resolveKnowledgeItem('card','invented',editorial),null);
 const path=resolveKnowledgeItem('path','everyday-nutrition',editorial);assert.equal(path?.slugs.length,3);assert.equal(path?.href,'/answers/balanced-meals');
});
test('knowledge saves are owner scoped, idempotent, versioned and retain unavailable snapshots',async()=>{
 const db=database();for(const id of ['alice','bob'])db.sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id,new Date().toISOString());
 const input={item_type:'card',item_id:'two-days-myth',collection:'strength',note:'Review this before planning.',status:'later'};const first=await writeKnowledgeSave(db,'alice',input,editorial),again=await writeKnowledgeSave(db,'alice',input,editorial);assert.equal(first.id,again.id);assert.equal(first.version,1);assert.equal((await listKnowledgeSaves(db,'bob',editorial)).length,0);
 await assert.rejects(writeKnowledgeSave(db,'alice',{...input,item_id:'restart-smaller',note:'My medication is changing.'},editorial),error=>error.code==='INVALID_KNOWLEDGE_NOTE');
 const updated=await writeKnowledgeSave(db,'alice',{...input,note:'Keep as a reference.',status:'reference',expected_version:1},editorial);assert.equal(updated.version,2);await assert.rejects(writeKnowledgeSave(db,'alice',{...input,expected_version:1},editorial),error=>error.code==='KNOWLEDGE_SAVE_CHANGED');
 const withdrawn={knowledgeNodes,sources:sources.map(source=>source.id==='hhs-2018'?{...source,rights_status:'withdrawn'}:source)};const retained=await listKnowledgeSaves(db,'alice',withdrawn);assert.equal(retained[0].content_status,'unavailable');assert.equal(retained[0].snapshot.title,'“Two workout days are useless.”');
 await deleteKnowledgeSave(db,'bob',{id:first.id,expected_version:2});assert.equal((await listKnowledgeSaves(db,'alice',editorial)).length,1);await deleteKnowledgeSave(db,'alice',{id:first.id,expected_version:2});assert.equal((await listKnowledgeSaves(db,'alice',editorial)).length,0);db.sql.close();
});
test('knowledge save API requires login, CSRF and preserves ownership',async()=>{
 const DB=database();for(const id of ['alice','bob']){DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(id,id,id+'@example.com',new Date().toISOString(),new Date().toISOString(),'2026-09-07');DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256((id==='alice'?'a':'b').repeat(64)),id,'2099-01-01','csrf-'+id);}const env={DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
 const request=(body,user='alice',headers={})=>new Request('https://fitrooted.com/api/knowledge-saves',{method:body===undefined?'GET':'POST',headers:{cookie:'__Host-fitrooted='+(user==='alice'?'a':'b').repeat(64),origin:'https://fitrooted.com','content-type':'application/json','x-csrf-token':'csrf-'+user,...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const save={op:'save',item_type:'answer',item_id:'strength-and-cardio',collection:'fat-loss',note:'Return to this.',status:'later'};assert.equal((await handleMember(request(save,'alice',{cookie:''}),env)).status,401);assert.equal((await handleMember(request(save,'alice',{'x-csrf-token':'wrong'}),env)).status,403);const response=await handleMember(request(save),env);assert.equal(response.status,200);const saved=await response.json();assert.equal((await (await handleMember(request(undefined,'bob'),env)).json()).items.length,0);await handleMember(request({op:'delete',id:saved.id,expected_version:saved.version},'bob'),env);assert.equal((await (await handleMember(request(undefined),env)).json()).items.length,1);DB.sql.close();
});

test('saved knowledge paths are versioned, owner scoped and retain reading-order snapshots',async()=>{
 const db=database();db.sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run('alice','alice','alice@example.com',new Date().toISOString());
 const saved=await writeKnowledgeSave(db,'alice',{item_type:'path',item_id:'beginner-strength',collection:'strength',note:'Use this order.',status:'next'},editorial);
 assert.equal(saved.snapshot.item_type,'path');assert.deepEqual(saved.snapshot.slugs,['getting-started','home-equipment','progress-gradually']);
 const listed=await listKnowledgeSaves(db,'alice',editorial);assert.equal(listed[0].content_status,'available');assert.equal(listed[0].snapshot.answer_titles.length,3);db.sql.close();
});
