import Link from 'next/link';
import {publishedMovementCourses,movementBase} from '../lib/movement-courses.mjs';

// Keep bibliographic detail visible while all reader navigation stays on FitRooted.
export default function SourceReferences({items=[],className}){
 return <ul className={className}>{items.map((source,index)=>{
  const path=typeof source.source_id==='string'&&/^[a-z0-9-]+$/.test(source.source_id)
   ?'/sources/'+source.source_id
   :typeof source.url==='string'&&(/^\/(?:answers|sources|knowledge\/chinese-wellness\/recipes)\/[a-z0-9-]+$/.test(source.url)||publishedMovementCourses.some(course=>course.lessons.some(lesson=>source.url===`${movementBase}/${course.id}/${lesson.id}`)))?source.url:null;
  return <li key={index}><details><summary>{source.title||'Source details'}</summary>
   {source.author&&<p>{source.author}{source.edition?' · '+source.edition:''}</p>}
   {source.location&&<p><strong>Look here:</strong> {source.location}</p>}
   {source.support_note&&<p><strong>Supports:</strong> {source.support_note}</p>}
   {path&&<Link href={path}>{path.startsWith('/sources/')?'About this source':path.startsWith(movementBase+'/')?'Open lesson & study notes':path.startsWith('/knowledge/chinese-wellness/recipes/')?'Open recipe & cooking steps':'Read the FitRooted answer'}</Link>}
  </details></li>;
 })}</ul>;
}
