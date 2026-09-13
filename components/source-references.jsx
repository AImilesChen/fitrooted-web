import Link from 'next/link';

// Keep bibliographic detail visible while all reader navigation stays on FitRooted.
export default function SourceReferences({items=[],className}){
 return <ul className={className}>{items.map((source,index)=>{
  const path=typeof source.source_id==='string'&&/^[a-z0-9-]+$/.test(source.source_id)
   ?'/sources/'+source.source_id
   :typeof source.url==='string'&&/^\/(?:answers|sources|knowledge\/chinese-wellness\/recipes)\/[a-z0-9-]+$/.test(source.url)?source.url:null;
  return <li key={index}><details><summary>{source.title||'Source details'}</summary>
   {source.author&&<p>{source.author}{source.edition?' · '+source.edition:''}</p>}
   {source.location&&<p><strong>Look here:</strong> {source.location}</p>}
   {source.support_note&&<p><strong>Supports:</strong> {source.support_note}</p>}
   {path&&<Link href={path}>{path.startsWith('/sources/')?'About this source':path.startsWith('/knowledge/chinese-wellness/recipes/')?'Open recipe & cooking steps':'Read the FitRooted answer'}</Link>}
  </details></li>;
 })}</ul>;
}
