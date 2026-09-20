import {publicationIssues} from './content-gate.mjs';
import {courseById,movementBase} from './movement-courses.mjs';
import {wellnessActions} from './wellness.mjs';

const time=value=>Number.isFinite(Date.parse(value))?Date.parse(value):0;
const published=(slug,nodes,sources,now)=>{
 const article=nodes.find(node=>node.slug===slug);
 return !!article&&!publicationIssues(article,sources,now).length;
};
const snapshot=row=>{try{const value=JSON.parse(row.snapshot);return value&&typeof value==='object'?value:{};}catch{return {};}};

function nextCourse(progress,nodes,sources,now){
 const ordered=[...progress].sort((a,b)=>time(b.updated_at)-time(a.updated_at)||String(a.course_id).localeCompare(String(b.course_id)));
 for(const row of ordered){
  const course=courseById(row.course_id),lesson=course?.lessons.find(item=>item.id===row.lesson_id);
  if(!course||!lesson||!published(course.slug,nodes,sources,now))continue;
  const reviewed=Array.isArray(row.reviewed)?row.reviewed.filter(id=>course.lessons.some(item=>item.id===id)):[];
  return {id:`course:${course.id}`,kind:'course',label:'SAVED LESSON',title:`${course.title} · ${lesson.title}`,detail:`${reviewed.length} of ${course.lessons.length} units marked reviewed · Saved learning record, not practice`,href:`${movementBase}/${course.id}/${lesson.id}`};
 }
 return null;
}

function actionOrder(a,b,today){
 const rank=row=>row.status==='planned'?(row.date>=today?0:1):2;
 const difference=rank(a)-rank(b);if(difference)return difference;
 if(a.status==='planned'&&b.status==='planned'&&a.date>=today&&b.date>=today)return a.date.localeCompare(b.date)||time(b.created_at)-time(a.created_at);
 return b.date.localeCompare(a.date)||time(b.created_at)-time(a.created_at);
}
function nextAction(actions,nodes,sources,now){
 const today=now.toISOString().slice(0,10),ordered=[...actions].filter(row=>['planned','done'].includes(row.status)).sort((a,b)=>actionOrder(a,b,today));
 for(const row of ordered){
  const template=wellnessActions.find(item=>item.id===row.action_id);
  if(!template||!published(template.slug,nodes,sources,now))continue;
  const saved=snapshot(row),title=typeof saved.title==='string'&&saved.title.trim()?saved.title:template.title;
  return {id:`action:${row.id}`,kind:'action',label:row.status==='done'?'MARKED DONE BY YOU':'SAVED TO MY PLAN',title,detail:row.status==='done'?`You marked this action done for ${row.date}.`:`Planned for ${row.date} · ${row.minutes} minute planning window`,href:'/app/plan'};
 }
 return null;
}

export function selectWellnessHomeReturn({progress=[],actions=[],knowledgeNodes=[],sources=[]},now=new Date()){
 const course=nextCourse(progress,knowledgeNodes,sources,now),action=nextAction(actions,knowledgeNodes,sources,now);
 return [course,action].filter(Boolean);
}
