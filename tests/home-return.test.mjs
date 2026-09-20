import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {recordArticleRead,selectHomeReturn} from '../lib/home-return.mjs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

function database(){const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));return {sql,prepare:query=>({bind:(...values)=>({run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}}),first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})}),batch:async statements=>Promise.all(statements.map(statement=>statement.run()))};}
const envFor=DB=>({DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'});
const sessionRequest=(path,token,options={})=>new Request('https://fitrooted.com'+path,{...options,headers:{cookie:`__Host-fitrooted=${token}`,...options.headers}});

test('return selection uses the newest available article and real saved and conversation records',()=>{
 const withdrawn=knowledgeNodes.map(node=>node.slug==='busy-week'?{...node,status:'withdrawn'}:node);
 const summary=selectHomeReturn({
  reads:[{article_slug:'busy-week',updated_at:'2026-09-20T10:00:00Z'},{article_slug:'strength-and-cardio',updated_at:'2026-09-19T10:00:00Z'}],
  savedActions:[{id:'one'},{id:'two'}],conversations:[{id:'old',question:'Older question',created_at:'2026-09-18T10:00:00Z'},{id:'new',question:'How do I return after a very busy week?',created_at:'2026-09-20T09:00:00Z'}],knowledgeNodes:withdrawn,sources
 });
 assert.deepEqual(summary.items.map(item=>item.id),['last-read','saved-answers','last-conversation']);
 assert.equal(summary.items[0].href,'/answers/strength-and-cardio');
 assert.equal(summary.items[1].title,'2 saved questions');
 assert.equal(summary.items[2].title,'How do I return after a very busy week?');
 assert.equal(selectHomeReturn({knowledgeNodes,sources}),null);
});

test('reading history is idempotent, owner scoped and capped at fifty entries',async()=>{
 const DB=database();
 try{
  DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run('owner','owner','owner@example.test','2026-01-01');
  await recordArticleRead(DB,'owner','strength-and-cardio',knowledgeNodes,sources,new Date('2026-09-19T10:00:00Z'));
  await recordArticleRead(DB,'owner','strength-and-cardio',knowledgeNodes,sources,new Date('2026-09-20T10:00:00Z'));
  const rows=DB.sql.prepare('SELECT * FROM user_reading_history WHERE user_id=?').all('owner');
  assert.equal(rows.length,1);assert.equal(rows[0].updated_at,'2026-09-20T10:00:00.000Z');
  for(let index=0;index<51;index++)DB.sql.prepare('INSERT OR REPLACE INTO user_reading_history(user_id,article_slug,updated_at) VALUES(?,?,?)').run('owner',`old-${index}`,new Date(Date.UTC(2026,7,1,0,index)).toISOString());
  await recordArticleRead(DB,'owner','strength-and-cardio',knowledgeNodes,sources,new Date('2026-09-21T10:00:00Z'));
  assert.equal(DB.sql.prepare('SELECT COUNT(*) count FROM user_reading_history WHERE user_id=?').get('owner').count,50);
  assert.equal(DB.sql.prepare('SELECT COUNT(*) count FROM user_reading_history WHERE user_id=? AND article_slug=?').get('owner','strength-and-cardio').count,1);
  await assert.rejects(recordArticleRead(DB,'owner','missing-answer',knowledgeNodes,sources),error=>error.code==='ANSWER_UNAVAILABLE');
 }finally{DB.sql.close();}
});

test('home return API covers login, csrf, ownership, duplicate reads and the export',async()=>{
 const DB=database(),token='b'.repeat(64),env=envFor(DB);
 try{
  for(const id of ['owner','other'])DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(id,id,id+'@example.test','2026-01-01','2026-01-01',CONSENT_VERSION);
  DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),'owner','2099-01-01T00:00:00Z','csrf');
  const anonymous=await handleMember(new Request('https://fitrooted.com/api/home-return'),env);assert.equal(anonymous.status,401);
  const rejected=await handleMember(sessionRequest('/api/home-return',token,{method:'POST',headers:{origin:'https://fitrooted.com','Content-Type':'application/json'},body:JSON.stringify({slug:'strength-and-cardio'})}),env);assert.equal(rejected.status,403);
  const options={method:'POST',headers:{origin:'https://fitrooted.com','Content-Type':'application/json','X-CSRF-Token':'csrf'},body:JSON.stringify({slug:'strength-and-cardio'})};
  assert.equal((await handleMember(sessionRequest('/api/home-return',token,options),env)).status,200);
  assert.equal((await handleMember(sessionRequest('/api/home-return',token,options),env)).status,200);
  DB.sql.prepare('INSERT INTO user_reading_history(user_id,article_slug,updated_at) VALUES(?,?,?)').run('other','busy-week','2026-09-20T11:00:00Z');
  const response=await handleMember(sessionRequest('/api/home-return',token),env),body=await response.json();
  assert.equal(response.status,200);assert.equal(body.summary.items[0].href,'/answers/strength-and-cardio');
  const exported=await handleMember(sessionRequest('/api/data/export',token,{method:'POST',headers:{origin:'https://fitrooted.com','Content-Type':'application/json','X-CSRF-Token':'csrf'},body:'{}'}),env),data=await exported.json();
  assert.deepEqual(data.reading_history.map(row=>row.article_slug),['strength-and-cardio']);
 }finally{DB.sql.close();}
});
