import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {listRoutines,writeRoutine} from '../lib/routine-store.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';
import {loginReturnPath} from '../lib/login-return.mjs';
import {safeNext} from '../lib/routes.mjs';

function fixture(){
 const sql=new DatabaseSync(':memory:');
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 for(const id of ['a','b'])sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id+'@example.test','2026-01-01');
 return {sql,prepare:query=>({bind:(...values)=>({run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}}),first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})})};
}
const save={op:'save',request_id:'routine-request-123',action_id:'evening-cue',name:'My evening reset',mode:'full',trigger_type:'after_event',trigger_value:'before-bed'};

test('routine plans are editable, pausable and owner scoped',async()=>{
 const db=fixture();try{
  await writeRoutine(db,'a',save);await writeRoutine(db,'a',save);
  let data=await listRoutines(db,'a');assert.equal(data.routines.length,1);assert.equal((await listRoutines(db,'b')).routines.length,0);
  const routine=data.routines[0];
  await assert.rejects(()=>writeRoutine(db,'b',{op:'update',id:routine.id,revision:1,name:'Other',mode:'simple',trigger_type:'now',trigger_value:'',status:'paused'}));
  await writeRoutine(db,'a',{op:'update',id:routine.id,revision:1,name:'Short evening',mode:'simple',trigger_type:'time',trigger_value:'21:30',status:'paused'});
  await assert.rejects(()=>writeRoutine(db,'a',{op:'update',id:routine.id,revision:1,name:'Stale',mode:'full',trigger_type:'now',trigger_value:'',status:'active'}));
  data=await listRoutines(db,'a');assert.equal(data.routines[0].status,'paused');assert.equal(data.routines[0].mode,'simple');assert.equal(data.routines[0].revision,2);
 }finally{db.sql.close();}
});

test('execution records preserve step state and survive plan deletion',async()=>{
 const db=fixture();try{
  await writeRoutine(db,'a',save);let data=await listRoutines(db,'a'),routine=data.routines[0];
  await writeRoutine(db,'a',{op:'start_run',request_id:'routine-run-1234',routine_id:routine.id});
  await writeRoutine(db,'a',{op:'start_run',request_id:'routine-run-1234',routine_id:routine.id});
  data=await listRoutines(db,'a');assert.equal(data.runs.length,1);assert.deepEqual(data.runs[0].statuses,['pending','pending','pending']);
  await writeRoutine(db,'a',{op:'update_run',id:data.runs[0].id,revision:1,statuses:['done','skipped','done'],status:'completed',feedback:'helpful'});
  data=await listRoutines(db,'a');assert.equal(data.runs[0].status,'completed');assert.equal(data.runs[0].feedback,'helpful');assert.ok(data.runs[0].completed_at);
  await writeRoutine(db,'a',{op:'delete',id:routine.id,revision:1});data=await listRoutines(db,'a');
  assert.equal(data.routines.length,0);assert.equal(data.runs.length,1);assert.equal(data.runs[0].routine_id,null);assert.equal(data.runs[0].snapshot.title,'Give your evening a simple ending');
 }finally{db.sql.close();}
});

test('routine validation rejects fabricated, health and inconsistent execution fields',async()=>{
 const db=fixture();try{
  for(const bad of [{...save,weight:65},{...save,action_id:'missing'},{...save,mode:'medical'},{...save,trigger_value:'unknown-event'},{...save,request_id:'x'}])await assert.rejects(()=>writeRoutine(db,'a',bad));
  await writeRoutine(db,'a',{...save,mode:'simple'});const routine=(await listRoutines(db,'a')).routines[0];
  await assert.rejects(()=>writeRoutine(db,'a',{op:'start_run',request_id:'routine-run-paused',routine_id:'missing-routine'}));
  await writeRoutine(db,'a',{op:'start_run',request_id:'routine-run-valid',routine_id:routine.id});const run=(await listRoutines(db,'a')).runs[0];
  await assert.rejects(()=>writeRoutine(db,'a',{op:'update_run',id:run.id,revision:1,statuses:['pending'],status:'completed',feedback:''}));
  await assert.rejects(()=>writeRoutine(db,'a',{op:'update_run',id:run.id,revision:1,statuses:['done'],status:'in_progress',feedback:'helpful'}));
 }finally{db.sql.close();}
});

test('routine API enforces login, onboarding, origin and csrf and supports login return',async()=>{
 const db=fixture(),token='c'.repeat(64),cookie='__Host-fitrooted='+token;try{
  db.sql.prepare('UPDATE users SET adult_confirmed_at=?,consent_version=? WHERE id=?').run('2026-01-01',CONSENT_VERSION,'a');
  db.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),'a','2099-01-01T00:00:00Z','routine-csrf');
  const env={DB:db,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
  const request=(body,headers={})=>new Request('https://fitrooted.com/api/routines',{method:'POST',headers:{cookie,origin:'https://fitrooted.com','x-csrf-token':'routine-csrf','content-type':'application/json',...headers},body:JSON.stringify(body)});
  assert.equal((await handleMember(request({op:'list'},{cookie:''}),env)).status,401);
  assert.equal((await handleMember(request({op:'list'},{origin:'https://evil.test'}),env)).status,403);
  assert.equal((await handleMember(request({op:'list'},{'x-csrf-token':'bad'}),env)).status,403);
  const saved=await handleMember(request(save),env),body=await saved.json();assert.equal(saved.status,200,JSON.stringify(body));assert.equal(body.routines.length,1);assert.deepEqual(body.available_action_ids.sort(),['desk-cue','evening-cue']);
  let routine=body.routines[0];
  let changed=await (await handleMember(request({op:'update',id:routine.id,revision:routine.revision,name:routine.name,mode:routine.mode,trigger_type:routine.trigger_type,trigger_value:routine.trigger_value,status:'paused'}),env)).json();assert.equal(changed.routines[0].status,'paused');
  routine=changed.routines[0];changed=await (await handleMember(request({op:'update',id:routine.id,revision:routine.revision,name:'Evening return',mode:'simple',trigger_type:'time',trigger_value:'21:15',status:'active'}),env)).json();assert.equal(changed.routines[0].name,'Evening return');
  routine=changed.routines[0];let executed=await (await handleMember(request({op:'start_run',request_id:'api-routine-run-123',routine_id:routine.id}),env)).json();assert.equal(executed.runs[0].status,'in_progress');assert.deepEqual(executed.runs[0].statuses,['pending']);
  const run=executed.runs[0];executed=await (await handleMember(request({op:'update_run',id:run.id,revision:run.revision,statuses:['done'],status:'completed',feedback:'helpful'}),env)).json();assert.equal(executed.runs[0].status,'completed');assert.equal(executed.runs[0].feedback,'helpful');
  const removed=await (await handleMember(request({op:'delete',id:routine.id,revision:routine.revision}),env)).json();assert.equal(removed.routines.length,0);assert.equal(removed.runs.length,1);assert.equal(removed.runs[0].routine_id,null);
  const listed=await (await handleMember(request({op:'list'}),env)).json();assert.equal(listed.runs[0].snapshot.title,'Give your evening a simple ending');
  db.sql.prepare('INSERT INTO editorial_heads(slug,withdrawn,updated_at) VALUES(?,?,?)').run('wellness-evening-routine',1,'2026-09-20');
  const unavailable=await (await handleMember(request({op:'list'}),env)).json();assert.equal(unavailable.available_action_ids.includes('evening-cue'),false);assert.equal((await handleMember(request({...save,request_id:'withdrawn-routine-1'}),env)).status,409);
  assert.equal(loginReturnPath('/knowledge/chinese-wellness/routines'),'/knowledge/chinese-wellness/routines');assert.equal(safeNext('/knowledge/chinese-wellness/routines'),'/knowledge/chinese-wellness/routines');assert.equal(loginReturnPath('//evil.test'),null);
 }finally{db.sql.close();}
});
