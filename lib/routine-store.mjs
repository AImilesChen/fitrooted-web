import {DomainError,exactKeys} from './member-domain.mjs';
import {wellnessActions} from './wellness.mjs';

const fields=['op','id','routine_id','action_id','name','mode','trigger_type','trigger_value','status','revision','statuses','feedback','request_id'];
const requestPattern=/^[\w-]{8,64}$/;
const triggerEvents=new Set(['after-dinner','before-bed','finish-task','lunch-break']);
const routineTemplate=id=>wellnessActions.find(item=>item.goal==='routine'&&item.id===id);
const parse=(value,fallback)=>{try{return JSON.parse(value);}catch{return fallback;}};
const changes=result=>Number(result?.meta?.changes||0);
const now=()=>new Date().toISOString();

export function routineSteps(action,mode){return mode==='simple'?[action.easier]:action.steps;}
function validateMode(value){if(!['full','simple'].includes(value))throw new DomainError('INVALID_ROUTINE','Choose the full or simpler routine.');return value;}
function validateName(value,fallback){const name=typeof value==='string'?value.trim():'';if(!name)return fallback;if(name.length>80||!/[\p{L}\p{N}]/u.test(name)||/[<>\r\n]/.test(name))throw new DomainError('INVALID_ROUTINE','Use a routine name up to 80 characters.');return name;}
function validateTrigger(type,value){
 if(type==='now'&&value==='')return;
 if(type==='time'&&typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return;
 if(type==='after_event'&&triggerEvents.has(value))return;
 throw new DomainError('INVALID_ROUTINE','Choose when this routine should begin.');
}
function publicRoutine(row){return {...row,snapshot:parse(row.snapshot,null)};}
function publicRun(row){return {...row,snapshot:parse(row.snapshot,null),statuses:parse(row.statuses,[])};}

export async function listRoutines(db,user){
 const routines=(await db.prepare('SELECT * FROM wellness_routines WHERE user_id=? ORDER BY updated_at DESC LIMIT 50').bind(user).all()).results.map(publicRoutine);
 const runs=(await db.prepare('SELECT * FROM wellness_routine_runs WHERE user_id=? ORDER BY updated_at DESC LIMIT 200').bind(user).all()).results.map(publicRun);
 return {routines,runs};
}

export async function writeRoutine(db,user,d){
 exactKeys(d,fields);
 if(d.op==='list')return listRoutines(db,user);
 if(d.op==='save'){
  const action=routineTemplate(d.action_id),mode=validateMode(d.mode);if(!action||typeof d.request_id!=='string'||!requestPattern.test(d.request_id))throw new DomainError('INVALID_ROUTINE','Choose a published routine and use a valid request.');
  validateTrigger(d.trigger_type,d.trigger_value);const name=validateName(d.name,action.title),stamp=now();
  const old=await db.prepare('SELECT * FROM wellness_routines WHERE user_id=? AND request_key=?').bind(user,d.request_id).first();
  if(old){if(old.action_id!==action.id||old.name!==name||old.mode!==mode||old.trigger_type!==d.trigger_type||old.trigger_value!==d.trigger_value)throw new DomainError('ROUTINE_CHANGED','Use a new request before saving changed details.',409);return listRoutines(db,user);}
  const result=await db.prepare(`INSERT OR IGNORE INTO wellness_routines(id,user_id,request_key,action_id,template_version,snapshot,name,mode,trigger_type,trigger_value,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM wellness_routines WHERE user_id=?)<50`).bind(crypto.randomUUID(),user,d.request_id,action.id,action.version,JSON.stringify(action),name,mode,d.trigger_type,d.trigger_value,stamp,stamp,user).run();
  if(!changes(result))throw new DomainError('ROUTINE_CAPACITY','Remove an unused routine before saving another.',409);
  return listRoutines(db,user);
 }
 if(d.op==='update'){
  if(typeof d.id!=='string'||!requestPattern.test(d.id)||!Number.isInteger(d.revision)||d.revision<1||!['active','paused'].includes(d.status))throw new DomainError('INVALID_ROUTINE','Reload the routine before editing.');
  const old=await db.prepare('SELECT * FROM wellness_routines WHERE id=? AND user_id=?').bind(d.id,user).first();if(!old)throw new DomainError('ROUTINE_CHANGED','This routine is no longer available. Reload your records.',409);
  const action=routineTemplate(old.action_id),mode=validateMode(d.mode);if(!action)throw new DomainError('ROUTINE_UNAVAILABLE','The routine template is no longer available.',409);
  validateTrigger(d.trigger_type,d.trigger_value);const name=validateName(d.name,action.title);
  const result=await db.prepare('UPDATE wellness_routines SET name=?,mode=?,trigger_type=?,trigger_value=?,status=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?').bind(name,mode,d.trigger_type,d.trigger_value,d.status,now(),d.id,user,d.revision).run();
  if(!changes(result))throw new DomainError('ROUTINE_CHANGED','This routine changed in another tab. Reload before editing.',409);
  return listRoutines(db,user);
 }
 if(d.op==='delete'){
  if(typeof d.id!=='string'||!requestPattern.test(d.id)||!Number.isInteger(d.revision)||d.revision<1)throw new DomainError('INVALID_ROUTINE','Reload the routine before removing it.');
  const result=await db.prepare('DELETE FROM wellness_routines WHERE id=? AND user_id=? AND revision=?').bind(d.id,user,d.revision).run();
  if(!changes(result))throw new DomainError('ROUTINE_CHANGED','This routine changed in another tab. Reload before removing it.',409);
  return listRoutines(db,user);
 }
 if(d.op==='start_run'){
  if(typeof d.request_id!=='string'||!requestPattern.test(d.request_id))throw new DomainError('INVALID_ROUTINE','Use a valid execution request.');
  const existing=await db.prepare('SELECT * FROM wellness_routine_runs WHERE id=? AND user_id=?').bind(d.request_id,user).first();if(existing)return listRoutines(db,user);
  let action,mode,routineId=null;
  if(d.routine_id){const routine=await db.prepare('SELECT * FROM wellness_routines WHERE id=? AND user_id=?').bind(d.routine_id,user).first();if(!routine||routine.status!=='active')throw new DomainError('ROUTINE_PAUSED','Resume this routine before starting it.',409);action=routineTemplate(routine.action_id);mode=routine.mode;routineId=routine.id;}else{action=routineTemplate(d.action_id);mode=validateMode(d.mode);}
  if(!action)throw new DomainError('ROUTINE_UNAVAILABLE','The routine template is no longer available.',409);
  const steps=routineSteps(action,mode),snapshot={action_id:action.id,template_version:action.version,title:action.title,mode,steps},stamp=now();
  const result=await db.prepare(`INSERT OR IGNORE INTO wellness_routine_runs(id,user_id,routine_id,action_id,template_version,snapshot,statuses,status,started_at,updated_at) SELECT ?,?,?,?,?,?,?, 'in_progress',?,? WHERE (SELECT COUNT(*) FROM wellness_routine_runs WHERE user_id=?)<200`).bind(d.request_id,user,routineId,action.id,action.version,JSON.stringify(snapshot),JSON.stringify(steps.map(()=> 'pending')),stamp,stamp,user).run();
  if(!changes(result))throw new DomainError('ROUTINE_HISTORY_CAPACITY','Routine history is full. Export your data before removing older records.',409);
  return listRoutines(db,user);
 }
 if(d.op==='update_run'){
  if(typeof d.id!=='string'||!requestPattern.test(d.id)||!Number.isInteger(d.revision)||d.revision<1||!['in_progress','paused','completed','stopped'].includes(d.status)||!['','helpful','neutral','change'].includes(d.feedback))throw new DomainError('INVALID_ROUTINE_RUN','Reload this practice before updating it.');
  const old=await db.prepare('SELECT * FROM wellness_routine_runs WHERE id=? AND user_id=?').bind(d.id,user).first();if(!old)throw new DomainError('ROUTINE_RUN_CHANGED','This practice record is no longer available.',409);
  const snapshot=parse(old.snapshot,null);if(!snapshot||!Array.isArray(snapshot.steps)||!Array.isArray(d.statuses)||d.statuses.length!==snapshot.steps.length||d.statuses.some(value=>!['pending','done','skipped'].includes(value)))throw new DomainError('INVALID_ROUTINE_RUN','Use one valid status for every routine step.');
  if(d.status==='completed'&&d.statuses.some(value=>value==='pending'))throw new DomainError('INVALID_ROUTINE_RUN','Complete or skip each step before finishing.');
  if(d.feedback&&d.status!=='completed')throw new DomainError('INVALID_ROUTINE_RUN','Feedback can be saved after a completed practice.');
  const terminal=['completed','stopped'].includes(d.status),stamp=now();
  const result=await db.prepare('UPDATE wellness_routine_runs SET statuses=?,status=?,feedback=?,revision=revision+1,updated_at=?,completed_at=? WHERE id=? AND user_id=? AND revision=?').bind(JSON.stringify(d.statuses),d.status,d.feedback,stamp,terminal?(old.completed_at||stamp):null,d.id,user,d.revision).run();
  if(!changes(result))throw new DomainError('ROUTINE_RUN_CHANGED','This practice changed in another tab. Reload before updating it.',409);
  return listRoutines(db,user);
 }
 throw new DomainError('INVALID_ROUTINE','Choose an available routine operation.');
}
