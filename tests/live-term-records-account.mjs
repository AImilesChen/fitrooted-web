import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

const base=process.env.TEST_URL;
if(!base)throw new Error('TEST_URL is required.');
const origin=process.env.SITE_ORIGIN||new URL(base).origin;
const id='terms-e2e-'+randomUUID(),otherId='terms-e2e-other-'+randomUUID(),token=randomBytes(32).toString('hex'),hash=createHash('sha256').update(token).digest('hex'),csrf=randomUUID(),planId='term-plan-'+randomUUID();
const now=new Date(),created=now.toISOString(),expires=new Date(now.getTime()+15*60*1000).toISOString(),date=created.slice(0,10),email=id+'@example.test';
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const npx=process.platform==='win32'?'npx.cmd':'npx';
function sql(command){
 const result=spawnSync(npx,['wrangler','d1','execute','DB','--remote','--command',command],{cwd:new URL('..',import.meta.url),encoding:'utf8',windowsHide:true,env:{...process.env,WRANGLER_LOG:'none'}});
 if(result.status!==0)throw new Error('Remote D1 command failed: '+(result.stderr||result.stdout||'unknown error').slice(-800));
}
const headers={cookie:`__Host-fitrooted=${token}`,origin,'content-type':'application/json'};
async function request(body){return fetch(base+'/api/term-records',{method:'POST',headers,body:JSON.stringify(body)});}
async function expect(response,status,label){const text=await response.text();assert.equal(response.status,status,`${label}: ${text.slice(0,500)}`);return text?JSON.parse(text):{};}

try{
 sql(`INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(${quote(id)},${quote(id)},${quote(email)},${quote(created)},${quote(created)},${quote(CONSENT_VERSION)}); INSERT INTO users(id,google_sub,email,created_at) VALUES(${quote(otherId)},${quote(otherId)},${quote(otherId+'@example.test')},${quote(created)}); INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(${quote(hash)},${quote(id)},${quote(expires)},${quote(csrf)}); INSERT INTO plans(id,user_id,template_id,days,minutes,version,created_at) VALUES(${quote(planId)},${quote(id)},'start-small','["Mon"]',20,1,${quote(created)});`);
 const session=await (await fetch(base+'/api/auth/session',{headers:{cookie:headers.cookie}})).json();assert.equal(session.authenticated,true);assert.equal(session.onboarded,true);assert.equal(session.csrf,csrf);headers['x-csrf-token']=csrf;

 const favoriteRequest='favorite-'+randomUUID();let data=await expect(await request({op:'save_favorite',request_id:favoriteRequest,term_id:'qiufen',subject:'guide',experience_id:''}),200,'save favorite');assert.equal(data.records.filter(item=>item.kind==='favorite').length,1);
 data=await expect(await request({op:'save_favorite',request_id:favoriteRequest,term_id:'qiufen',subject:'guide',experience_id:''}),200,'idempotent favorite');assert.equal(data.records.filter(item=>item.kind==='favorite').length,1);
 data=await expect(await request({op:'save_observation',request_id:'observation-'+randomUUID(),term_id:'qiufen',experience_id:'qiufen-repeat-observation',note:'Production test observed a cloud edge beside the same window frame.',observed_on:date,environment:'mild'}),200,'save observation');let observation=data.records.find(item=>item.kind==='observation');assert.equal(observation.content_status,'available');
 data=await expect(await request({op:'save_recent',request_id:'recent-'+randomUUID(),term_id:'bailu',revision:0}),200,'save recent');assert.equal(data.records.find(item=>item.kind==='recent').term_id,'bailu');
 data=await expect(await request({op:'save_plan_link',request_id:'plan-link-'+randomUUID(),term_id:'qiufen',experience_id:'qiufen-repeat-observation',linked_type:'plan',linked_id:planId}),200,'link owned plan');assert.equal(data.records.filter(item=>item.kind==='plan_link').length,1);assert.equal(data.records.some(item=>'completed_at' in item||'status' in item),false);
 await expect(await request({op:'update_observation',id:observation.id,request_id:'stale-'+randomUUID(),revision:observation.revision+1,note:'A stale edit must fail.',observed_on:date,environment:'mild'}),409,'reject stale observation');

 sql(`INSERT INTO user_term_records(id,user_id,request_key,kind,term_id,experience_id,note,environment,revision,created_at,updated_at) VALUES(${quote('withdrawn-'+randomUUID())},${quote(id)},${quote('withdrawn-'+randomUUID())},'observation','qiufen','retired-experience','Retained after source withdrawal.','skip',1,${quote(created)},${quote(created)});`);
 data=await expect(await request({op:'list'}),200,'reload history');assert.ok(data.records.some(item=>item.note==='Retained after source withdrawal.'&&item.content_status==='withdrawn'));assert.ok(data.records.some(item=>item.id===observation.id));
 await expect(await request({op:'remove',id:observation.id,revision:observation.revision}),200,'remove owned observation');
 const anonymous=await fetch(base+'/api/term-records',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op:'list'})});assert.equal(anonymous.status,401);
 console.log(JSON.stringify({result:'PASS',checks:['authenticated session','favorite idempotency','observation history','recent term','owned plan link','stale-version rejection','withdrawn-content retention','owner removal','anonymous rejection'],syntheticUsersRemoved:true}));
}finally{
 sql(`DELETE FROM sessions WHERE user_id=${quote(id)}; DELETE FROM users WHERE id IN (${quote(id)},${quote(otherId)});`);
}
