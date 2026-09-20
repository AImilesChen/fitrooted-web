import {DomainError,exactKeys} from './member-domain.mjs';
import {experiencesForTerm,guideForTerm,solarTerms} from './solar-terms.mjs';

/** @typedef {{id:string,user_id:string,request_key:string,kind:'favorite'|'observation'|'recent'|'plan_link'|'completed',term_id:string,subject:''|'guide'|'experience',experience_id:string,note:string,observed_on:string|null,environment:'skip'|'cool'|'mild'|'warm'|'wet',linked_type:''|'plan'|'routine',linked_id:string,revision:number,created_at:string,updated_at:string}} UserTermRecord */

const fields=['op','id','request_id','kind','term_id','subject','experience_id','note','observed_on','environment','linked_type','linked_id','revision'];
const requestPattern=/^[\w-]{8,64}$/;
const environments=new Set(['skip','cool','mild','warm','wet']);
const healthText=/(?:diagnos|medicat|prescri|symptom|pain|injur|pregnan|blood pressure|body fat|weight|疾病|用药|疼痛|伤病|怀孕|血压|体重|体脂)/iu;
const stamp=()=>new Date().toISOString();
const changes=result=>Number(result?.meta?.changes||0);
const validTerm=id=>solarTerms.some(term=>term.id===id&&term.status==='published');
const validExperience=(termId,id)=>experiencesForTerm(termId).some(experience=>experience.id===id);
function requestId(value){if(typeof value!=='string'||!requestPattern.test(value))throw new DomainError('INVALID_TERM_RECORD','Use a valid save request.');return value;}
function termId(value){if(typeof value!=='string'||!validTerm(value))throw new DomainError('TERM_UNAVAILABLE','Choose an available solar term.',409);return value;}
function environment(value){if(!environments.has(value))throw new DomainError('INVALID_TERM_RECORD','Choose one listed environment option.');return value;}
function observationText(value){const note=typeof value==='string'?value.trim():'';if(!note||note.length>1000||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(note)||healthText.test(note))throw new DomainError('INVALID_TERM_NOTE','Write up to 1,000 characters about visible, audible or practical observations. Do not include health information.');return note;}
function observedDate(value){if(value===null||value===undefined||value==='')return null;const today=new Date().toISOString().slice(0,10),date=new Date(value+'T00:00:00Z');if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(date.valueOf())||date.toISOString().slice(0,10)!==value||value>today||date.valueOf()<Date.now()-366*86400000)throw new DomainError('INVALID_TERM_NOTE','Choose a date within the last year.');return value;}
function recordAvailability(row){
 const termAvailable=validTerm(row.term_id);
 if(!termAvailable)return 'withdrawn';
 if(row.subject==='guide')return guideForTerm(row.term_id)?'available':'withdrawn';
 if(row.experience_id)return validExperience(row.term_id,row.experience_id)?'available':'withdrawn';
 return 'available';
}
function publicRecord(row){return {...row,revision:Number(row.revision),content_status:recordAvailability(row)};}
async function targetExists(db,user,type,id){if(typeof id!=='string'||!requestPattern.test(id))return false;if(type==='routine')return !!await db.prepare('SELECT id FROM wellness_routines WHERE id=? AND user_id=?').bind(id,user).first();if(type==='plan')return !!await db.prepare('SELECT id FROM plans WHERE id=? AND user_id=?').bind(id,user).first();return false;}
async function requestRecord(db,user,key){return db.prepare('SELECT * FROM user_term_records WHERE user_id=? AND request_key=?').bind(user,key).first();}
function same(existing,values){return Object.entries(values).every(([key,value])=>(existing[key]??null)===(value??null));}
async function assertRequestAvailable(db,user,key,values){const existing=await requestRecord(db,user,key);if(!existing)return null;if(!same(existing,values))throw new DomainError('TERM_RECORD_CHANGED','Use a new request before saving changed details.',409);return existing;}

export async function listTermRecords(db,user){
 const [records,completions,plans,routines]=await Promise.all([
  db.prepare('SELECT * FROM user_term_records WHERE user_id=? ORDER BY updated_at DESC LIMIT 300').bind(user).all(),
  db.prepare("SELECT id,user_id,request_key,kind,term_id,'' subject,experience_id,'' note,completed_on observed_on,'skip' environment,'' linked_type,'' linked_id,revision,created_at,updated_at FROM user_term_completions WHERE user_id=? ORDER BY updated_at DESC LIMIT 100").bind(user).all(),
  db.prepare('SELECT id,template_id,version,created_at FROM plans WHERE user_id=? ORDER BY version DESC,created_at DESC LIMIT 30').bind(user).all(),
  db.prepare("SELECT id,name,status,revision,updated_at FROM wellness_routines WHERE user_id=? ORDER BY updated_at DESC LIMIT 50").bind(user).all(),
 ]);
 return {records:[...records.results,...completions.results].sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).map(publicRecord),plan_targets:[...routines.results.map(item=>({id:item.id,type:'routine',label:item.name,status:item.status})),...plans.results.map(item=>({id:item.id,type:'plan',label:`${item.template_id} · version ${item.version}`,status:'available'}))]};
}

export async function writeTermRecord(db,user,data){
 exactKeys(data,fields);if(data.op==='list')return listTermRecords(db,user);
 if(data.op==='save_completion'){
  const request=requestId(data.request_id),term=termId(data.term_id),experience=validExperience(term,data.experience_id)?data.experience_id:null,completed=observedDate(data.observed_on)||new Date().toISOString().slice(0,10);
  if(!experience)throw new DomainError('EXPERIENCE_UNAVAILABLE','Choose a published experience.',409);
  const existing=await db.prepare('SELECT id FROM user_term_completions WHERE user_id=? AND term_id=? AND experience_id=?').bind(user,term,experience).first();if(existing)return listTermRecords(db,user);
  const now=stamp(),result=await db.prepare("INSERT OR IGNORE INTO user_term_completions(id,user_id,request_key,term_id,experience_id,completed_on,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),user,request,term,experience,completed,now,now).run();
  if(!changes(result))throw new DomainError('TERM_RECORD_CHANGED','Completion changed in another tab. Reload before saving.',409);return listTermRecords(db,user);
 }
 if(data.op==='save_favorite'){
  const request=requestId(data.request_id),term=termId(data.term_id),subject=['guide','experience'].includes(data.subject)?data.subject:null,experience=subject==='experience'&&validExperience(term,data.experience_id)?data.experience_id:'';
  if(!subject||(subject==='guide'&&!guideForTerm(term))||(subject==='experience'&&!experience))throw new DomainError('INVALID_TERM_RECORD','Choose a published guide or experience.');
  const values={kind:'favorite',term_id:term,subject,experience_id:experience};if(await assertRequestAvailable(db,user,request,values))return listTermRecords(db,user);
  const existing=await db.prepare("SELECT id FROM user_term_records WHERE user_id=? AND kind='favorite' AND term_id=? AND subject=? AND experience_id=?").bind(user,term,subject,experience).first();if(existing)return listTermRecords(db,user);
  const now=stamp(),result=await db.prepare("INSERT OR IGNORE INTO user_term_records(id,user_id,request_key,kind,term_id,subject,experience_id,created_at,updated_at) SELECT ?,?,?,'favorite',?,?,?,?,? WHERE (SELECT COUNT(*) FROM user_term_records WHERE user_id=? AND kind='favorite')<48").bind(crypto.randomUUID(),user,request,term,subject,experience,now,now,user).run();
  if(!changes(result)){const raced=await requestRecord(db,user,request),duplicate=await db.prepare("SELECT id FROM user_term_records WHERE user_id=? AND kind='favorite' AND term_id=? AND subject=? AND experience_id=?").bind(user,term,subject,experience).first();if((raced&&same(raced,values))||duplicate)return listTermRecords(db,user);throw new DomainError('TERM_RECORD_CAPACITY','Remove an older favorite before saving another.',409);}return listTermRecords(db,user);
 }
 if(data.op==='save_observation'){
  const request=requestId(data.request_id),term=termId(data.term_id),experience=validExperience(term,data.experience_id)?data.experience_id:null,note=observationText(data.note),observed=observedDate(data.observed_on),local=environment(data.environment);
  if(!experience)throw new DomainError('EXPERIENCE_UNAVAILABLE','Choose a published experience.',409);
  const values={kind:'observation',term_id:term,experience_id:experience,note,observed_on:observed,environment:local};if(await assertRequestAvailable(db,user,request,values))return listTermRecords(db,user);
  const now=stamp(),result=await db.prepare("INSERT OR IGNORE INTO user_term_records(id,user_id,request_key,kind,term_id,experience_id,note,observed_on,environment,created_at,updated_at) SELECT ?,?,?,'observation',?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM user_term_records WHERE user_id=? AND kind='observation')<100").bind(crypto.randomUUID(),user,request,term,experience,note,observed,local,now,now,user).run();
  if(!changes(result)){const raced=await requestRecord(db,user,request);if(raced&&same(raced,values))return listTermRecords(db,user);throw new DomainError('TERM_RECORD_CAPACITY','Observation history is full. Export your data before removing older notes.',409);}return listTermRecords(db,user);
 }
 if(data.op==='update_observation'){
  const request=requestId(data.request_id),note=observationText(data.note),observed=observedDate(data.observed_on),local=environment(data.environment);
  if(typeof data.id!=='string'||!requestPattern.test(data.id)||!Number.isInteger(data.revision)||data.revision<1)throw new DomainError('INVALID_TERM_RECORD','Reload the observation before editing.');
  const old=await db.prepare("SELECT * FROM user_term_records WHERE id=? AND user_id=? AND kind='observation'").bind(data.id,user).first();if(!old)throw new DomainError('TERM_RECORD_CHANGED','This observation is no longer available.',409);
  if(old.request_key===request&&same(old,{note,observed_on:observed,environment:local}))return listTermRecords(db,user);
  if(await requestRecord(db,user,request))throw new DomainError('TERM_RECORD_CHANGED','Use a new request before saving changed details.',409);
  const result=await db.prepare("UPDATE user_term_records SET request_key=?,note=?,observed_on=?,environment=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND kind='observation' AND revision=?").bind(request,note,observed,local,stamp(),data.id,user,data.revision).run();
  if(!changes(result))throw new DomainError('TERM_RECORD_CHANGED','This observation changed in another tab. Reload before editing.',409);return listTermRecords(db,user);
 }
 if(data.op==='save_recent'){
  const request=requestId(data.request_id),term=termId(data.term_id),values={kind:'recent',term_id:term};if(await assertRequestAvailable(db,user,request,values))return listTermRecords(db,user);
  const old=await db.prepare("SELECT * FROM user_term_records WHERE user_id=? AND kind='recent'").bind(user).first(),now=stamp();
  if(!old){if(data.revision!==0)throw new DomainError('TERM_RECORD_CHANGED','Reload recent viewing before saving.',409);const result=await db.prepare("INSERT OR IGNORE INTO user_term_records(id,user_id,request_key,kind,term_id,created_at,updated_at) VALUES(?,?,?,'recent',?,?,?)").bind(crypto.randomUUID(),user,request,term,now,now).run();if(!changes(result)){const raced=await requestRecord(db,user,request);if(raced&&same(raced,values))return listTermRecords(db,user);throw new DomainError('TERM_RECORD_CHANGED','Recent viewing changed in another tab. Reload before saving.',409);}}
  else{if(!Number.isInteger(data.revision)||data.revision!==Number(old.revision))throw new DomainError('TERM_RECORD_CHANGED','Recent viewing changed in another tab. Reload before saving.',409);const result=await db.prepare("UPDATE user_term_records SET request_key=?,term_id=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND kind='recent' AND revision=?").bind(request,term,now,old.id,user,data.revision).run();if(!changes(result))throw new DomainError('TERM_RECORD_CHANGED','Recent viewing changed in another tab. Reload before saving.',409);}
  return listTermRecords(db,user);
 }
 if(data.op==='save_plan_link'){
  const request=requestId(data.request_id),term=termId(data.term_id),experience=validExperience(term,data.experience_id)?data.experience_id:null,type=['plan','routine'].includes(data.linked_type)?data.linked_type:null;
  if(!experience||!type||!await targetExists(db,user,type,data.linked_id))throw new DomainError('PLAN_LINK_UNAVAILABLE','Choose one of your current plans or routines.',409);
  const values={kind:'plan_link',term_id:term,experience_id:experience,linked_type:type,linked_id:data.linked_id};if(await assertRequestAvailable(db,user,request,values))return listTermRecords(db,user);
  const duplicate=await db.prepare("SELECT id FROM user_term_records WHERE user_id=? AND kind='plan_link' AND term_id=? AND experience_id=? AND linked_type=? AND linked_id=?").bind(user,term,experience,type,data.linked_id).first();if(duplicate)return listTermRecords(db,user);
  const now=stamp(),result=await db.prepare("INSERT OR IGNORE INTO user_term_records(id,user_id,request_key,kind,term_id,experience_id,linked_type,linked_id,created_at,updated_at) SELECT ?,?,?,'plan_link',?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM user_term_records WHERE user_id=? AND kind='plan_link')<48").bind(crypto.randomUUID(),user,request,term,experience,type,data.linked_id,now,now,user).run();
  if(!changes(result)){const raced=await requestRecord(db,user,request),duplicate=await db.prepare("SELECT id FROM user_term_records WHERE user_id=? AND kind='plan_link' AND term_id=? AND experience_id=? AND linked_type=? AND linked_id=?").bind(user,term,experience,type,data.linked_id).first();if((raced&&same(raced,values))||duplicate)return listTermRecords(db,user);throw new DomainError('TERM_RECORD_CAPACITY','Remove an older plan link before saving another.',409);}return listTermRecords(db,user);
 }
 if(data.op==='remove'){
  if(typeof data.id!=='string'||!requestPattern.test(data.id)||!Number.isInteger(data.revision)||data.revision<1)throw new DomainError('INVALID_TERM_RECORD','Reload the record before removing it.');
  const result=await db.prepare('DELETE FROM user_term_records WHERE id=? AND user_id=? AND revision=?').bind(data.id,user,data.revision).run();if(!changes(result)){const completion=await db.prepare('DELETE FROM user_term_completions WHERE id=? AND user_id=? AND revision=?').bind(data.id,user,data.revision).run();if(!changes(completion))throw new DomainError('TERM_RECORD_CHANGED','This record changed in another tab or is no longer available.',409);}return listTermRecords(db,user);
 }
 throw new DomainError('INVALID_TERM_RECORD','Choose an available term-record operation.');
}
