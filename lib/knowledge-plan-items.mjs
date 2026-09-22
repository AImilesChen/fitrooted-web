import {publicationIssues} from './content-gate.mjs';
import {DomainError,exactKeys,localScope} from './member-domain.mjs';
import {subscriptionEntitlement} from './payments.mjs';

const idPattern=/^[0-9a-f-]{20,50}$/i,slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const now=()=>new Date().toISOString();
const parse=row=>row?{...row,snapshot:JSON.parse(row.snapshot),version:Number(row.version)}:null;
const actionText=value=>{if(typeof value!=='string')throw new DomainError('INVALID_KNOWLEDGE_ACTION','Review the proposed next step.');const text=value.trim();if(text.length<3||text.length>500||localScope(text))throw new DomainError('INVALID_KNOWLEDGE_ACTION','Use 3–500 characters about a general practical next step. Do not include health information or body measurements.');return text;};
const articleFor=(slug,editorial)=>editorial.knowledgeNodes.find(item=>item.slug===slug&&!publicationIssues(item,editorial.sources).length);
async function requireMembership(db,userId){const entitlement=await subscriptionEntitlement(db,userId);if(!entitlement.active)throw new DomainError('MEMBERSHIP_REQUIRED','An active Membership is required to add a Knowledge next step directly to My Plan.',403);return entitlement;}

export async function listKnowledgePlanItems(db,userId,editorial){
 const rows=await db.prepare('SELECT id,article_slug,action_text,status,snapshot,version,created_at,updated_at FROM knowledge_plan_items WHERE user_id=? ORDER BY updated_at DESC,id DESC').bind(userId).all();
 return (rows.results||[]).map(row=>({...parse(row),content_status:articleFor(row.article_slug,editorial)?'available':'unavailable'}));
}

export async function writeKnowledgePlanItem(db,userId,data,editorial){
 if(!data||typeof data!=='object'||Array.isArray(data)||!['save','update','confirm','delete'].includes(data.op))throw new DomainError('INVALID_KNOWLEDGE_ACTION','Choose a Knowledge next step.');
 if(data.op==='delete'){
  exactKeys(data,['op','id','expected_version']);
  if(!idPattern.test(data.id||'')||!Number.isInteger(data.expected_version))throw new DomainError('INVALID_KNOWLEDGE_ACTION','Reload this item before removing it.');
  const result=await db.prepare('DELETE FROM knowledge_plan_items WHERE id=? AND user_id=? AND version=?').bind(data.id,userId,data.expected_version).run();
  if(!result.meta?.changes&&await db.prepare('SELECT id FROM knowledge_plan_items WHERE id=? AND user_id=?').bind(data.id,userId).first())throw new DomainError('KNOWLEDGE_ACTION_CHANGED','This item changed in another tab. Reload before removing it.',409);
  return {deleted:true};
 }
 await requireMembership(db,userId);
 if(data.op==='save'){
  exactKeys(data,['op','article_slug','action_text']);
  if(!slugPattern.test(data.article_slug||''))throw new DomainError('INVALID_KNOWLEDGE_ACTION','Choose a published Knowledge answer.');
  const article=articleFor(data.article_slug,editorial);if(!article)throw new DomainError('KNOWLEDGE_UNAVAILABLE','This Knowledge answer is not currently available.',409);
  const text=actionText(data.action_text),stamp=now(),snapshot={title:article.title,href:'/answers/'+article.slug,topic:article.topic,source_ids:[...new Set(article.claims.map(claim=>claim.source_id))],suggested_next:article.next,reviewed_at:article.reviewed_at};
  const existing=await db.prepare('SELECT id,article_slug,action_text,status,snapshot,version,created_at,updated_at FROM knowledge_plan_items WHERE user_id=? AND article_slug=?').bind(userId,article.slug).first();
  if(existing){const current=parse(existing);if(current.action_text===text&&current.status==='draft')return current;throw new DomainError('KNOWLEDGE_ACTION_EXISTS','This answer already has a My Plan item. Edit it from My Plan.',409);}
  await db.prepare("INSERT INTO knowledge_plan_items(id,user_id,article_slug,action_text,status,snapshot,version,created_at,updated_at) VALUES(?,?,?,?,?,?,1,?,?)").bind(crypto.randomUUID(),userId,article.slug,text,'draft',JSON.stringify(snapshot),stamp,stamp).run();
  return parse(await db.prepare('SELECT id,article_slug,action_text,status,snapshot,version,created_at,updated_at FROM knowledge_plan_items WHERE user_id=? AND article_slug=?').bind(userId,article.slug).first());
 }
 exactKeys(data,['op','id','action_text','expected_version']);
 if(!idPattern.test(data.id||'')||!Number.isInteger(data.expected_version))throw new DomainError('INVALID_KNOWLEDGE_ACTION','Reload this item before changing it.');
 const current=await db.prepare('SELECT id,article_slug,action_text,status,snapshot,version,created_at,updated_at FROM knowledge_plan_items WHERE id=? AND user_id=?').bind(data.id,userId).first();if(!current)throw new DomainError('KNOWLEDGE_ACTION_UNAVAILABLE','This My Plan item is unavailable.',404);
 const text=actionText(data.action_text);if(Number(current.version)!==data.expected_version)throw new DomainError('KNOWLEDGE_ACTION_CHANGED','This item changed in another tab. Reload before saving it.',409);
 const status=data.op==='confirm'?'confirmed':'draft',result=await db.prepare('UPDATE knowledge_plan_items SET action_text=?,status=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=?').bind(text,status,now(),data.id,userId,data.expected_version).run();
 if(!result.meta?.changes)throw new DomainError('KNOWLEDGE_ACTION_CHANGED','This item changed in another tab. Reload before saving it.',409);
 return parse(await db.prepare('SELECT id,article_slug,action_text,status,snapshot,version,created_at,updated_at FROM knowledge_plan_items WHERE id=? AND user_id=?').bind(data.id,userId).first());
}
