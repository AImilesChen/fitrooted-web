import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

const base=process.env.TEST_URL;
if(!base)throw new Error('TEST_URL is required.');
const origin=process.env.SITE_ORIGIN||new URL(base).origin;
const id='movement-e2e-'+randomUUID(),token=randomBytes(32).toString('hex'),hash=createHash('sha256').update(token).digest('hex'),csrf=randomUUID();
const now=new Date(),created=now.toISOString(),expires=new Date(now.getTime()+15*60*1000).toISOString(),date=created.slice(0,10),email=id+'@example.test',sessionId='practice-'+randomUUID();
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const npx=process.platform==='win32'?'npx.cmd':'npx';
function sql(command){
 const result=spawnSync(npx,['wrangler','d1','execute','DB','--remote','--command',command],{cwd:new URL('..',import.meta.url),encoding:'utf8',windowsHide:true,env:{...process.env,WRANGLER_LOG:'none'}});
 if(result.status!==0)throw new Error('Remote D1 command failed: '+(result.stderr||result.stdout||'unknown error').slice(-800));
}
const headers={cookie:`__Host-fitrooted=${token}`,origin,'content-type':'application/json'};
async function request(path,body){return fetch(base+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})});}
async function expectStatus(response,status,label){if(response.status!==status){const detail=(await response.text()).slice(0,500);assert.equal(response.status,status,`${label}: ${detail}`);}}

try{
 sql(`INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(${quote(id)},${quote(id)},${quote(email)},${quote(created)},${quote(created)},${quote(CONSENT_VERSION)}); INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(${quote(hash)},${quote(id)},${quote(expires)},${quote(csrf)});`);
 const session=await (await request('/api/auth/session')).json();
 assert.equal(session.authenticated,true);assert.equal(session.onboarded,true);assert.equal(session.csrf,csrf);
 headers['x-csrf-token']=csrf;
 let response=await request('/api/courses',{op:'progress',course:'baduanjin',lesson:'movements-3-4',revision:0,bookmarked:true,reviewed:['prepare','movements-1-2']});await expectStatus(response,200,'save learning progress');
 response=await request('/api/courses',{op:'session',course:'baduanjin',lesson:'movements-3-4',revision:0,id:sessionId,date,kind:'practice',minutes:8,status:'completed'});await expectStatus(response,200,'save practice record');
 const loaded=await (await request('/api/courses',{op:'list'})).json();
 assert.equal(loaded.progress[0].lesson_id,'movements-3-4');assert.deepEqual(loaded.progress[0].reviewed,['prepare','movements-1-2']);assert.equal(loaded.sessions[0].status,'completed');assert.equal(loaded.sessions[0].kind,'practice');
 const home=await (await request('/api/wellness-home')).json();assert.equal(home.items[0].label,'SAVED LESSON');assert.match(home.items[0].href,/\/baduanjin\/movements-3-4$/);
 const anonymous=await fetch(base+'/api/courses',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op:'list'})});assert.equal(anonymous.status,401);
 console.log(JSON.stringify({result:'PASS',checks:['authenticated session','save current lesson','save completed practice','reload records','continue-learning return','anonymous rejection'],syntheticUserRemoved:true}));
}finally{
 sql(`DELETE FROM course_sessions WHERE user_id=${quote(id)}; DELETE FROM course_progress WHERE user_id=${quote(id)}; DELETE FROM sessions WHERE user_id=${quote(id)}; DELETE FROM users WHERE id=${quote(id)};`);
}
