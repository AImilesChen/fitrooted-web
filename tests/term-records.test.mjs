import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {listTermRecords,writeTermRecord} from '../lib/term-record-store.mjs';
import {experiencesForTerm,guideForTerm} from '../lib/solar-terms.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';
import {sha256} from '../lib/member-store.mjs';

function fixture(){
 const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 for(const id of ['a','b'])sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id+'@example.test','2026-01-01');
 return {sql,prepare:query=>({bind:(...values)=>({run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}}),first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})})};
}
const favorite={op:'save_favorite',request_id:'favorite-request-1',term_id:'qiufen',subject:'guide',experience_id:''};
const observation={op:'save_observation',request_id:'observe-request-1',term_id:'qiufen',experience_id:'qiufen-repeat-observation',note:'Cloud moved across the same window view; the tree stayed still.',observed_on:'2026-09-20',environment:'mild'};

test('all twenty-four terms have distinct complete experiences and reviewed guides',()=>{
 const ids=['lichun','yushui','jingzhe','chunfen','qingming','guyu','lixia','xiaoman','mangzhong','xiazhi','xiaoshu','dashu','liqiu','chushu','bailu','qiufen','hanlu','shuangjiang','lidong','xiaoxue','daxue','dongzhi','xiaohan','dahan'],experienceIds=[];
 for(const id of ids){const guide=guideForTerm(id),experiences=experiencesForTerm(id);assert.ok(guide,id);assert.equal(guide.status,'published');assert.deepEqual(guide.sections.map(section=>section.id),['name','astronomy','culture','foodway']);assert.equal(experiences.length,1,id);const experience=experiences[0];experienceIds.push(experience.id);assert.equal(experience.preparation.length,2);assert.equal(experience.steps.length,3);assert.ok(experience.output);assert.ok(experience.indoorAlternative);assert.equal(experience.provenance,'editorial_activity');}
 assert.equal(new Set(experienceIds).size,24);
 assert.notEqual(experiencesForTerm('liqiu')[0].steps.join(' '),experiencesForTerm('shuangjiang')[0].steps.join(' '));
 assert.ok(guideForTerm('dongzhi'));assert.equal(experiencesForTerm('dongzhi').length,1);
});

test('term records keep favorites, observations and recent viewing owner scoped and versioned',async()=>{
 const db=fixture();try{
  await writeTermRecord(db,'a',favorite);await writeTermRecord(db,'a',favorite);await writeTermRecord(db,'a',observation);await writeTermRecord(db,'a',observation);
  let data=await listTermRecords(db,'a');assert.equal(data.records.filter(item=>item.kind==='favorite').length,1);assert.equal(data.records.filter(item=>item.kind==='observation').length,1);assert.equal((await listTermRecords(db,'b')).records.length,0);
  await writeTermRecord(db,'a',{op:'save_recent',request_id:'recent-request-1',term_id:'bailu',revision:0});data=await listTermRecords(db,'a');let recent=data.records.find(item=>item.kind==='recent');assert.equal(recent.term_id,'bailu');
  await writeTermRecord(db,'a',{op:'save_recent',request_id:'recent-request-2',term_id:'qiufen',revision:recent.revision});recent=(await listTermRecords(db,'a')).records.find(item=>item.kind==='recent');assert.equal(recent.term_id,'qiufen');assert.equal(recent.revision,2);
  await assert.rejects(()=>writeTermRecord(db,'a',{op:'save_recent',request_id:'recent-request-3',term_id:'hanlu',revision:1}),error=>error.code==='TERM_RECORD_CHANGED');
  const note=(await listTermRecords(db,'a')).records.find(item=>item.kind==='observation');await writeTermRecord(db,'a',{op:'update_observation',id:note.id,request_id:'observe-update-1',revision:note.revision,note:'The cloud cleared. The same tree moved in a light breeze.',observed_on:'2026-09-20',environment:'mild'});
  await assert.rejects(()=>writeTermRecord(db,'a',{op:'update_observation',id:note.id,request_id:'observe-update-2',revision:1,note:'Stale note.',observed_on:'2026-09-20',environment:'mild'}),error=>error.code==='TERM_RECORD_CHANGED');
 }finally{db.sql.close();}
});

test('plan associations require a real owned target and never create a completion record',async()=>{
 const db=fixture();try{
  db.sql.prepare("INSERT INTO plans(id,user_id,template_id,days,minutes,version,created_at) VALUES('plan-owned-123','a','start-small','[\"Mon\"]',20,1,'2026-09-20')").run();
  const link={op:'save_plan_link',request_id:'term-plan-link-1',term_id:'qiufen',experience_id:'qiufen-repeat-observation',linked_type:'plan',linked_id:'plan-owned-123'};
  await writeTermRecord(db,'a',link);await writeTermRecord(db,'a',link);let data=await listTermRecords(db,'a');assert.equal(data.records.filter(item=>item.kind==='plan_link').length,1);assert.equal(data.plan_targets.length,1);assert.equal(data.records.some(item=>Object.hasOwn(item,'completed_at')||Object.hasOwn(item,'status')),false);
  await assert.rejects(()=>writeTermRecord(db,'b',{...link,request_id:'term-plan-link-b'}),error=>error.code==='PLAN_LINK_UNAVAILABLE');
  db.sql.prepare("DELETE FROM plans WHERE id='plan-owned-123' AND user_id='a'").run();data=await listTermRecords(db,'a');assert.equal(data.records.filter(item=>item.kind==='plan_link').length,0);
 }finally{db.sql.close();}
});

test('completion is created only by an explicit user action and remains separate from notes',async()=>{
 const db=fixture();try{
  assert.equal((await listTermRecords(db,'a')).records.some(item=>item.kind==='completed'),false);
  const command={op:'save_completion',request_id:'term-complete-1',term_id:'dongzhi',experience_id:'dongzhi-local-observation',observed_on:'2026-09-20'};
  await writeTermRecord(db,'a',command);await writeTermRecord(db,'a',command);
  const owner=await listTermRecords(db,'a'),other=await listTermRecords(db,'b'),completion=owner.records.find(item=>item.kind==='completed');
  assert.ok(completion);assert.equal(completion.term_id,'dongzhi');assert.equal(completion.observed_on,'2026-09-20');assert.equal(other.records.length,0);
  await writeTermRecord(db,'a',{op:'remove',id:completion.id,revision:completion.revision});assert.equal((await listTermRecords(db,'a')).records.some(item=>item.kind==='completed'),false);
 }finally{db.sql.close();}
});

test('term record validation rejects fabricated experiences, health notes and unknown fields',async()=>{
 const db=fixture();try{
  for(const bad of [{...favorite,health:'private'},{...favorite,term_id:'missing'},{...favorite,term_id:'dongzhi',subject:'unknown',request_id:'draft-guide-1'},{...observation,experience_id:'made-up'},{...observation,note:'My blood pressure changed.'},{...observation,environment:'automatic-weather'}])await assert.rejects(()=>writeTermRecord(db,'a',bad));
 }finally{db.sql.close();}
});

test('withdrawn source content keeps the owner record but reports it unavailable',async()=>{
 const db=fixture();try{
  db.sql.prepare("INSERT INTO user_term_records(id,user_id,request_key,kind,term_id,experience_id,note,environment,revision,created_at,updated_at) VALUES('withdrawn-note-1','a','withdrawn-request-1','observation','qiufen','retired-experience','A retained personal observation.','mild',1,'2026-09-20','2026-09-20')").run();
  const owner=await listTermRecords(db,'a'),other=await listTermRecords(db,'b');assert.equal(owner.records[0].content_status,'withdrawn');assert.equal(owner.records[0].note,'A retained personal observation.');assert.equal(other.records.length,0);
 }finally{db.sql.close();}
});

test('dedicated API enforces login, onboarding, origin and CSRF',async()=>{
 const db=fixture(),token='c'.repeat(64),cookie='__Host-fitrooted='+token;try{
  db.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),'a','2099-01-01T00:00:00Z','term-csrf');
  const env={DB:db,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
  const request=(body,headers={})=>new Request('https://fitrooted.com/api/term-records',{method:'POST',headers:{cookie,origin:'https://fitrooted.com','x-csrf-token':'term-csrf','content-type':'application/json',...headers},body:JSON.stringify(body)});
  assert.equal((await handleMember(request({op:'list'},{cookie:''}),env)).status,401);assert.equal((await handleMember(request({op:'list'}),env)).status,403);
  db.sql.prepare('UPDATE users SET adult_confirmed_at=?,consent_version=? WHERE id=?').run('2026-01-01',CONSENT_VERSION,'a');
  assert.equal((await handleMember(request({op:'list'},{origin:'https://evil.test'}),env)).status,403);assert.equal((await handleMember(request({op:'list'},{'x-csrf-token':'wrong'}),env)).status,403);
  const saved=await handleMember(request(favorite),env),body=await saved.json();assert.equal(saved.status,200,JSON.stringify(body));assert.equal(body.records.length,1);assert.deepEqual(body.plan_targets,[]);
 }finally{db.sql.close();}
});
