import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

const base=process.env.TEST_URL;
if(!base)throw new Error('TEST_URL is required.');
const origin=process.env.SITE_ORIGIN||new URL(base).origin;
const id='routines-e2e-'+randomUUID(),token=randomBytes(32).toString('hex'),hash=createHash('sha256').update(token).digest('hex'),csrf=randomUUID();
const now=new Date(),created=now.toISOString(),expires=new Date(now.getTime()+15*60*1000).toISOString(),email=id+'@example.test';
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const npx=process.platform==='win32'?'npx.cmd':'npx';
function sql(command){
 const result=spawnSync(npx,['wrangler','d1','execute','DB','--remote','--command',command],{cwd:new URL('..',import.meta.url),encoding:'utf8',windowsHide:true,env:{...process.env,WRANGLER_LOG:'none'}});
 if(result.status!==0)throw new Error('Remote D1 command failed: '+(result.stderr||result.stdout||'unknown error').slice(-800));
}
const headers={cookie:`__Host-fitrooted=${token}`,origin,'content-type':'application/json'};
async function request(body){return fetch(base+'/api/routines',{method:'POST',headers,body:JSON.stringify(body)});}
async function expect(response,status,label){const text=await response.text();assert.equal(response.status,status,`${label}: ${text.slice(0,500)}`);return text?JSON.parse(text):{};}

try{
 sql(`INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(${quote(id)},${quote(id)},${quote(email)},${quote(created)},${quote(created)},${quote(CONSENT_VERSION)}); INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(${quote(hash)},${quote(id)},${quote(expires)},${quote(csrf)});`);
 const session=await (await fetch(base+'/api/auth/session',{headers:{cookie:headers.cookie}})).json();
 assert.equal(session.authenticated,true);assert.equal(session.onboarded,true);assert.equal(session.csrf,csrf);headers['x-csrf-token']=csrf;

 const requestId='routine-plan-'+randomUUID();
 let data=await expect(await request({op:'save',request_id:requestId,action_id:'evening-cue',name:'Production evening reset',mode:'full',trigger_type:'after_event',trigger_value:'before-bed'}),200,'save routine');
 assert.equal(data.routines.length,1);assert.ok(data.available_action_ids.includes('evening-cue'));
 let routine=data.routines[0];
 data=await expect(await request({op:'save',request_id:requestId,action_id:'evening-cue',name:'Production evening reset',mode:'full',trigger_type:'after_event',trigger_value:'before-bed'}),200,'idempotent save');
 assert.equal(data.routines.length,1);

 data=await expect(await request({op:'update',id:routine.id,revision:routine.revision,name:'Production short reset',mode:'simple',trigger_type:'time',trigger_value:'21:15',status:'paused'}),200,'edit and pause routine');
 routine=data.routines[0];assert.equal(routine.mode,'simple');assert.equal(routine.status,'paused');
 data=await expect(await request({op:'update',id:routine.id,revision:routine.revision,name:routine.name,mode:routine.mode,trigger_type:routine.trigger_type,trigger_value:routine.trigger_value,status:'active'}),200,'resume routine');
 routine=data.routines[0];assert.equal(routine.status,'active');

 const runId='routine-run-'+randomUUID();
 data=await expect(await request({op:'start_run',request_id:runId,routine_id:routine.id}),200,'start routine run');
 assert.equal(data.runs.length,1);assert.equal(data.runs[0].status,'in_progress');assert.deepEqual(data.runs[0].statuses,['pending']);
 data=await expect(await request({op:'start_run',request_id:runId,routine_id:routine.id}),200,'idempotent run start');
 assert.equal(data.runs.length,1);
 let run=data.runs[0];
 data=await expect(await request({op:'update_run',id:run.id,revision:run.revision,statuses:['pending'],status:'paused',feedback:''}),200,'pause routine run');
 run=data.runs[0];assert.equal(run.status,'paused');
 data=await expect(await request({op:'update_run',id:run.id,revision:run.revision,statuses:['done'],status:'completed',feedback:'helpful'}),200,'complete routine run');
 run=data.runs[0];assert.equal(run.status,'completed');assert.equal(run.feedback,'helpful');assert.ok(run.completed_at);

 data=await expect(await request({op:'delete',id:routine.id,revision:routine.revision}),200,'delete routine plan');
 assert.equal(data.routines.length,0);assert.equal(data.runs.length,1);assert.equal(data.runs[0].routine_id,null);assert.equal(data.runs[0].snapshot.title,'Give your evening a simple ending');
 const listed=await expect(await request({op:'list'}),200,'reload retained history');
 assert.equal(listed.runs[0].status,'completed');assert.equal(listed.runs[0].routine_id,null);

 const anonymous=await fetch(base+'/api/routines',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op:'list'})});assert.equal(anonymous.status,401);
 console.log(JSON.stringify({result:'PASS',checks:['authenticated session','idempotent save','edit and pause','resume','idempotent execution start','pause and complete execution','history retained after plan deletion','anonymous rejection'],syntheticUserRemoved:true}));
}finally{
 sql(`DELETE FROM wellness_routine_runs WHERE user_id=${quote(id)}; DELETE FROM wellness_routines WHERE user_id=${quote(id)}; DELETE FROM sessions WHERE user_id=${quote(id)}; DELETE FROM users WHERE id=${quote(id)};`);
}
