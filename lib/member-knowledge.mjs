import {publicationIssues} from './content-gate.mjs';
import {knowledgePaths} from './knowledge-visual-content.mjs';
import {knowledgeViewer,loadKnowledgePolicies,projectKnowledge} from './knowledge-access.mjs';
import {DomainError,exactKeys} from './member-domain.mjs';

const statuses=new Set(['in_progress','completed','revisit']);
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const timestamp=()=>new Date().toISOString();

export async function listKnowledgeProgress(db,userId){
 const rows=await db.prepare('SELECT article_slug,status,version,completed_at,updated_at FROM user_knowledge_progress WHERE user_id=? ORDER BY updated_at DESC,article_slug').bind(userId).all();
 return (rows.results||[]).map(row=>({...row,version:Number(row.version)}));
}

export async function writeKnowledgeProgress(db,userId,data,editorial){
 if(!data||typeof data!=='object')throw new DomainError('INVALID_KNOWLEDGE_PROGRESS','Choose a published answer and reading status.');
 exactKeys(data,['article_slug','status','expected_version'],['expected_version']);
 if(!slugPattern.test(data.article_slug||'')||!statuses.has(data.status))throw new DomainError('INVALID_KNOWLEDGE_PROGRESS','Choose a published answer and reading status.');
 const article=editorial.knowledgeNodes.find(item=>item.slug===data.article_slug&&!publicationIssues(item,editorial.sources).length);
 if(!article)throw new DomainError('KNOWLEDGE_UNAVAILABLE','This answer is no longer available.',409);
 const current=await db.prepare('SELECT article_slug,status,version,completed_at,updated_at FROM user_knowledge_progress WHERE user_id=? AND article_slug=?').bind(userId,data.article_slug).first();
 if(current){
  if(data.expected_version===undefined&&current.status===data.status)return {...current,version:Number(current.version)};
  if(!Number.isInteger(data.expected_version)||data.expected_version!==Number(current.version))throw new DomainError('KNOWLEDGE_PROGRESS_CHANGED','This reading status changed in another tab. Reload before updating it.',409);
  const now=timestamp(),completedAt=data.status==='completed'?(current.completed_at||now):null;
  const result=await db.prepare('UPDATE user_knowledge_progress SET status=?,version=version+1,completed_at=?,updated_at=? WHERE user_id=? AND article_slug=? AND version=?').bind(data.status,completedAt,now,userId,data.article_slug,current.version).run();
  if(!result.meta?.changes)throw new DomainError('KNOWLEDGE_PROGRESS_CHANGED','This reading status changed in another tab. Reload before updating it.',409);
 }else{
  const now=timestamp();
  await db.prepare('INSERT INTO user_knowledge_progress(user_id,article_slug,status,version,completed_at,updated_at) VALUES(?,?,?,1,?,?)').bind(userId,data.article_slug,data.status,data.status==='completed'?now:null,now).run();
 }
 const row=await db.prepare('SELECT article_slug,status,version,completed_at,updated_at FROM user_knowledge_progress WHERE user_id=? AND article_slug=?').bind(userId,data.article_slug).first();
 return {...row,version:Number(row.version)};
}

export async function buildMemberKnowledgeSystem(db,user,editorial,savedKnowledge=[]){
 const [viewer,policies,progress,reads]=await Promise.all([
  knowledgeViewer(db,user),loadKnowledgePolicies(db),listKnowledgeProgress(db,user.id),
  db.prepare('SELECT article_slug,updated_at FROM user_reading_history WHERE user_id=? ORDER BY updated_at DESC,article_slug LIMIT 50').bind(user.id).all()
 ]);
 const projected=projectKnowledge(editorial,viewer,policies),bySlug=new Map(projected.knowledgeNodes.map(item=>[item.slug,item])),progressBySlug=new Map(progress.map(item=>[item.article_slug,item]));
 const compact=item=>({slug:item.slug,title:item.title,description:item.description,topic:item.topic,reading_minutes:item.reading_minutes,access_tier:item.access_tier,access_state:item.access_state});
 const recent=(reads.results||[]).map(row=>{const item=bySlug.get(row.article_slug);return item?{...compact(item),viewed_at:row.updated_at,progress:progressBySlug.get(item.slug)||null}:null;}).filter(Boolean).slice(0,12);
 const paths=knowledgePaths.map(path=>{const items=path.slugs.map(slug=>bySlug.get(slug)).filter(Boolean);const complete=items.filter(item=>progressBySlug.get(item.slug)?.status==='completed').length,opened=items.filter(item=>(reads.results||[]).some(row=>row.article_slug===item.slug)).length,next=items.find(item=>progressBySlug.get(item.slug)?.status!=='completed');return {id:path.id,label:path.label,description:path.description,topic:path.topic,total:items.length,opened,completed:complete,next_slug:next?.slug||null,items:items.map(item=>({...compact(item),progress:progressBySlug.get(item.slug)||null}))};});
 const anchors=[...new Set([recent[0]?.slug,...savedKnowledge.filter(item=>item.item_type==='answer').map(item=>item.item_id),...progress.map(item=>item.article_slug)].filter(Boolean))].slice(0,4);
 const graphNodes=new Map(),edges=[];
 for(const slug of anchors){const item=bySlug.get(slug);if(!item)continue;graphNodes.set(slug,compact(item));for(const relatedSlug of item.related||[]){const related=bySlug.get(relatedSlug);if(!related)continue;graphNodes.set(relatedSlug,compact(related));edges.push({from:slug,to:relatedSlug});}}
 return {viewer_status:viewer.status,recent,progress:progress.map(record=>{const item=bySlug.get(record.article_slug);return item?{...record,...compact(item)}:null;}).filter(Boolean),paths,graph:{nodes:[...graphNodes.values()],edges},deep_topics:projected.knowledgeNodes.filter(item=>item.access_tier==='member').map(compact)};
}
