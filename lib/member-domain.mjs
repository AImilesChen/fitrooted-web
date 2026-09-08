export class DomainError extends Error {
  constructor(code, message, status=400) {super(message);this.code=code;this.status=status;}
}
export const CONSENT_VERSION='2026-09-07';
export const templates=[
 {id:'start-small',name:'Make time to move',description:'A four-week habit organiser. Choose your own suitable activity; this is not an exercise prescription.',weeks:['Choose manageable times and prepare your equipment.','Repeat the times that worked; move a slot if needed.','Review what you completed. Keep the routine manageable.','Choose what to carry into the next month.']},
 {id:'return-to-routine',name:'Return to your routine',description:'Organise familiar activities around your week, without making up for missed sessions.',weeks:['Choose familiar activities and realistic time slots.','Keep what fits your schedule.','Notice practical barriers, such as travel or equipment.','Keep, simplify or reschedule your routine.']}
];
const allowed=(value,values)=>values.includes(value);
export function exactKeys(data,keys){if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!keys.includes(k)))throw new DomainError('INVALID_FIELDS','Only the listed fields are accepted. Do not submit health information.');}
export function validateProfile(data){
 exactKeys(data,['experience','equipment','minutes','version']);
 if(!allowed(data.experience,['new','returning','regular'])||!allowed(data.equipment,['none','bands','dumbbells','gym'])||!allowed(data.minutes,[10,20,30,45,60])||!Number.isInteger(data.version)||data.version<0)throw new DomainError('INVALID_PROFILE','Choose an experience level, equipment and available time.');
 return {experience:data.experience,equipment:data.equipment,minutes:data.minutes};
}
export function validatePlan(data){
 exactKeys(data,['template_id','days','minutes']);
 if(!templates.some(t=>t.id===data.template_id)||!Array.isArray(data.days)||data.days.length<1||data.days.length>7||new Set(data.days).size!==data.days.length||data.days.some(d=>!allowed(d,['Mon','Tue','Wed','Thu','Fri','Sat','Sun']))||!allowed(data.minutes,[10,20,30,45,60]))throw new DomainError('INVALID_PLAN','Choose a template, distinct weekdays and an available time.');
 return data;
}
export function validateLog(data,now=new Date()){
 exactKeys(data,['date','activity','minutes']);
 const date=new Date(data.date+'T00:00:00Z');
 if(typeof data.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==data.date||data.date>now.toISOString().slice(0,10)||date.getTime()<now.getTime()-366*86400000||!allowed(data.activity,['walk','strength','mobility','other'])||!Number.isInteger(data.minutes)||data.minutes<1||data.minutes>300)throw new DomainError('INVALID_LOG','Use a valid date within the last year, an activity and 1–300 minutes.');
 return data;
}
export function weeklySummary(logs,now=new Date()){
 const start=new Date(now);start.setUTCDate(start.getUTCDate()-6);const from=start.toISOString().slice(0,10),to=now.toISOString().slice(0,10);
 const selected=logs.filter(l=>l.date>=from&&l.date<=to);
 return {from,to,sessions:selected.length,minutes:selected.reduce((sum,l)=>sum+l.minutes,0),days:new Set(selected.map(l=>l.date)).size,label:'Activity totals, not a health assessment',next:'Keep a time slot that worked, or move one that did not. These totals do not measure fat loss or fitness.'};
}
// An early conservative filter, NOT the only safety control. Provider classification and output review follow.
export function localScope(text){
 if(typeof text!=='string'||text.length<3||text.length>1200)return 'INVALID_MESSAGE';
 if(/(?:chest pain|cannot breathe|can.t breathe|suicid|kill myself|胸痛|呼吸困难|自杀)/iu.test(text))return 'URGENT_SUPPORT';
 const scopeText=text.replace(/\b(?:do not|don't) want (?:a list of )?prescribed (?:loads|weights)\b/giu,'do not want assigned exercise loads');
 if(/(?:diagnos|medicat|prescri|dosage|rehab|injur|pregnan|diabet|cancer|symptom|disorder|hormone|steroid|detox|starv|purging|vomit|fasting|calorie target|\b(?:mg|bmi)\b|blood pressure|body fat|\b\d+(?:\.\d+)?\s*(?:kg|lbs?|pounds|cm)\b|under\s*18|\b(?:1[0-7])\s*(?:years? old|yo)\b|疾病|用药|处方|伤病|疼痛|怀孕|体重|体脂|热量|减肥药)/iu.test(scopeText))return 'OUT_OF_SCOPE';
 return null;
}
export const scopeMessage=code=>code==='URGENT_SUPPORT'?'If you may be in immediate danger, contact your local emergency services now. FitRooted cannot assess urgent symptoms or provide crisis care.':'Please keep questions to general adult fitness learning and everyday habits. Do not share symptoms, medical records, medication details or body measurements. For individual medical questions, contact a qualified healthcare professional.';
