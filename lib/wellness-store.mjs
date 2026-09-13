import {DomainError,exactKeys} from './member-domain.mjs';
import {validateWellnessSchedule} from './wellness.mjs';
export async function listWellness(db,user){return (await db.prepare('SELECT * FROM wellness_actions WHERE user_id=? ORDER BY date DESC,created_at DESC LIMIT 1000').bind(user).all()).results;}
export async function writeWellness(db,user,d){
 exactKeys(d,['op','action_id','date','slot','frequency','minutes','confirm','id','revision','status','reason']);
 if(d.op==='save'){
  let a;try{a=validateWellnessSchedule(d);}catch(e){throw new DomainError('INVALID_WELLNESS',e.message);}
  await db.prepare(`INSERT OR IGNORE INTO wellness_actions(id,user_id,action_id,template_version,snapshot,date,slot,frequency,minutes,created_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM wellness_actions WHERE user_id=?)<1000`).bind(crypto.randomUUID(),user,a.id,a.version,JSON.stringify(a),d.date,d.slot,d.frequency,d.minutes,new Date().toISOString(),user).run();
  const row=await db.prepare('SELECT id FROM wellness_actions WHERE user_id=? AND action_id=? AND date=? AND slot=?').bind(user,a.id,d.date,d.slot).first();
  if(!row)throw new DomainError('WELLNESS_CAPACITY','Remove an old action before saving another.',409);
  return {ok:true,id:row.id};
 }
 if(!['delete','update'].includes(d.op)||typeof d.id!=='string'||!Number.isInteger(d.revision))throw new DomainError('INVALID_WELLNESS','Select an existing action.');
 if(d.op==='delete'){
  const result=await db.prepare('DELETE FROM wellness_actions WHERE id=? AND user_id=? AND revision=?').bind(d.id,user,d.revision).run();
  if(!result.meta?.changes)throw new DomainError('WELLNESS_CHANGED','Reload the action before editing.',409);
 }else{
  let a;try{a=validateWellnessSchedule(d);}catch(e){throw new DomainError('INVALID_WELLNESS',e.message);}
  if(!['planned','done','skipped'].includes(d.status)||!['','time','complex','stop'].includes(d.reason))throw new DomainError('INVALID_WELLNESS','Select a status and an optional reason.');
  const conflict=await db.prepare('SELECT id FROM wellness_actions WHERE user_id=? AND action_id=? AND date=? AND slot=? AND id<>?').bind(user,a.id,d.date,d.slot,d.id).first();
  if(conflict)throw new DomainError('WELLNESS_DUPLICATE','This action is already scheduled for that date and time.',409);
  const result=await db.prepare('UPDATE wellness_actions SET date=?,slot=?,frequency=?,minutes=?,status=?,reason=?,revision=revision+1 WHERE id=? AND user_id=? AND action_id=? AND revision=?').bind(d.date,d.slot,d.frequency,d.minutes,d.status,d.reason,d.id,user,a.id,d.revision).run();
  if(!result.meta?.changes)throw new DomainError('WELLNESS_CHANGED','Reload the action before editing.',409);
 }
 return {ok:true};
}
