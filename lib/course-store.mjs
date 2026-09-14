import {courseById} from './movement-courses.mjs';
import {DomainError,exactKeys} from './member-domain.mjs';
export async function listCourses(db,user){return {progress:(await db.prepare('SELECT * FROM course_progress WHERE user_id=? ORDER BY updated_at DESC').bind(user).all()).results.map(p=>({...p,reviewed:JSON.parse(p.reviewed)})),sessions:(await db.prepare('SELECT * FROM course_sessions WHERE user_id=? ORDER BY date DESC,created_at DESC LIMIT 500').bind(user).all()).results};}
export async function writeCourse(db,user,d){
 exactKeys(d,['op','course','lesson','revision','bookmarked','reviewed','id','date','kind','minutes','status']);
 if(d.op==='list')return listCourses(db,user);
 const c=courseById(d.course);if(!c||!c.lessons.some(l=>l.id===d.lesson))throw new DomainError('INVALID_COURSE','Choose a published lesson.');
 if(!Number.isInteger(d.revision)||d.revision<0)throw new DomainError('INVALID_COURSE','Reload your learning record.');
 let result;
 if(d.op==='progress'){
  if(typeof d.bookmarked!=='boolean'||!Array.isArray(d.reviewed)||d.reviewed.length>c.lessons.length||new Set(d.reviewed).size!==d.reviewed.length||d.reviewed.some(id=>!c.lessons.some(l=>l.id===id)))throw new DomainError('INVALID_COURSE','Use published lessons for your reviewed list.');
  const args=[d.lesson,+d.bookmarked,JSON.stringify(d.reviewed),new Date().toISOString()];
  result=d.revision===0?await db.prepare('INSERT OR IGNORE INTO course_progress(lesson_id,bookmarked,reviewed,updated_at,user_id,course_id) VALUES(?,?,?,?,?,?)').bind(...args,user,c.id).run():await db.prepare('UPDATE course_progress SET lesson_id=?,bookmarked=?,reviewed=?,updated_at=?,revision=revision+1 WHERE user_id=? AND course_id=? AND revision=?').bind(...args,user,c.id,d.revision).run();
 }else if(['session','update'].includes(d.op)){
  if(typeof d.date!=='string'||!/^20\d\d-\d\d-\d\d$/.test(d.date)||!Number.isFinite(Date.parse(d.date))||new Date(d.date).toISOString().slice(0,10)!==d.date||!['learning','practice'].includes(d.kind)||!['planned','completed','canceled'].includes(d.status)||!Number.isInteger(d.minutes)||d.minutes<1||d.minutes>180||typeof d.id!=='string'||!/^[-\w]{8,64}$/.test(d.id))throw new DomainError('INVALID_COURSE','Choose a valid date, type and 1–180 minutes.');
  if(d.status==='completed'&&d.date>new Date().toISOString().slice(0,10))throw new DomainError('INVALID_COURSE','A future appointment cannot be recorded as completed.');
  if(d.op==='session'){
   const old=await db.prepare('SELECT * FROM course_sessions WHERE id=? AND user_id=?').bind(d.id,user).first();
   if(old){if(old.course_id!==c.id||old.lesson_id!==d.lesson||old.date!==d.date||old.minutes!==d.minutes||old.kind!==d.kind||old.status!==d.status)throw new DomainError('COURSE_CHANGED','Use a new record identifier for changed details.',409);return listCourses(db,user);}
   result=await db.prepare('INSERT OR IGNORE INTO course_sessions(id,user_id,course_id,lesson_id,date,kind,minutes,status,created_at) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM course_sessions WHERE user_id=?)<500').bind(d.id,user,c.id,d.lesson,d.date,d.kind,d.minutes,d.status,new Date().toISOString(),user).run();
  }else result=await db.prepare('UPDATE course_sessions SET date=?,kind=?,minutes=?,status=?,revision=revision+1 WHERE id=? AND user_id=? AND course_id=? AND lesson_id=? AND revision=?').bind(d.date,d.kind,d.minutes,d.status,d.id,user,c.id,d.lesson,d.revision).run();
 }else throw new DomainError('INVALID_COURSE','Choose an available operation.');
 if(!result.meta.changes)throw new DomainError('COURSE_CHANGED','Your record changed or the 500-entry limit was reached. Reload before editing.',409);
 return listCourses(db,user);
}
