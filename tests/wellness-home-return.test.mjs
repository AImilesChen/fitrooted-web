import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {selectWellnessHomeReturn} from '../lib/wellness-home-return.mjs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

const now=new Date('2026-09-19T12:00:00Z');
const progress=(course_id,lesson_id,updated_at,reviewed=[])=>({course_id,lesson_id,updated_at,reviewed});
const action=(id,action_id,date,created_at,status='planned')=>({id,action_id,date,created_at,status,minutes:5,snapshot:JSON.stringify({title:`Saved ${action_id}`})});
const input=(changes={})=>({progress:[],actions:[],knowledgeNodes,sources,...changes});
function database(){const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));return {sql,prepare:query=>({bind:(...values)=>({run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}}),first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})})};}

test('no valid personal records produces no home return items',()=>{
 assert.deepEqual(selectWellnessHomeReturn(input(),now),[]);
 assert.deepEqual(selectWellnessHomeReturn(input({progress:[progress('missing','missing','2026-09-19')],actions:[action('x','missing','2026-09-20','2026-09-19')]}),now),[]);
});

test('multiple records choose the newest valid course and nearest current or future planned action',()=>{
 const items=selectWellnessHomeReturn(input({
  progress:[progress('baduanjin','prepare','2026-09-17',['prepare']),progress('tai-chi','observe-2','2026-09-18',['observe-1'])],
  actions:[action('later','evening-cue','2026-09-24','2026-09-18'),action('near','desk-cue','2026-09-20','2026-09-16'),action('past','culture-read','2026-09-10','2026-09-19')]
 }),now);
 assert.equal(items.length,2);
 assert.equal(items[0].id,'course:tai-chi');
 assert.equal(items[0].label,'SAVED LESSON');
 assert.match(items[0].detail,/Saved learning record, not practice/);
 assert.equal(items[1].id,'action:near');
 assert.equal(items[1].label,'SAVED TO MY PLAN');
});

test('withdrawn content is skipped and the next valid record is selected',()=>{
 const withdrawn=knowledgeNodes.map(node=>['beginner-tai-chi','wellness-desk-prompts'].includes(node.slug)?{...node,status:'withdrawn'}:node);
 const items=selectWellnessHomeReturn(input({
  knowledgeNodes:withdrawn,
  progress:[progress('tai-chi','observe-2','2026-09-19'),progress('baduanjin','prepare','2026-09-18')],
  actions:[action('desk','desk-cue','2026-09-20','2026-09-19'),action('evening','evening-cue','2026-09-21','2026-09-18')]
 }),now);
 assert.equal(items[0].id,'course:baduanjin');
 assert.equal(items[1].id,'action:evening');
});

test('skipped actions stay out and completed actions keep an explicit user-recorded label',()=>{
 const items=selectWellnessHomeReturn(input({actions:[action('skip','desk-cue','2026-09-20','2026-09-19','skipped'),action('done','evening-cue','2026-09-18','2026-09-18','done')]}),now);
 assert.equal(items.length,1);
 assert.equal(items[0].id,'action:done');
 assert.equal(items[0].label,'MARKED DONE BY YOU');
 assert.match(items[0].detail,/You marked/);
});

test('home return endpoint requires login and returns only the signed-in owner records',async()=>{
 const DB=database(),token='a'.repeat(64),env={DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
 try{
  for(const id of ['owner','other'])DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(id,id,id+'@example.test','2026-01-01','2026-01-01',CONSENT_VERSION);
  DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),'owner','2099-01-01T00:00:00Z','csrf');
  DB.sql.prepare('INSERT INTO course_progress(user_id,course_id,lesson_id,reviewed,updated_at) VALUES(?,?,?,?,?)').run('owner','baduanjin','prepare','[]','2026-09-18T00:00:00Z');
  DB.sql.prepare('INSERT INTO course_progress(user_id,course_id,lesson_id,reviewed,updated_at) VALUES(?,?,?,?,?)').run('other','tai-chi','observe-2','[]','2026-09-19T00:00:00Z');
  const anonymous=await handleMember(new Request('https://fitrooted.com/api/wellness-home'),env);assert.equal(anonymous.status,401);
  const response=await handleMember(new Request('https://fitrooted.com/api/wellness-home',{headers:{cookie:`__Host-fitrooted=${token}`}}),env),body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual(body.items.map(item=>item.id),['course:baduanjin']);
 }finally{DB.sql.close();}
});
