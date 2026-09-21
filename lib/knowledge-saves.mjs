import {publicationIssues} from './content-gate.mjs';
import {homepageKnowledgeCards,knowledgePaths} from './knowledge-visual-content.mjs';
import {DomainError,localScope} from './member-domain.mjs';

const collections=new Set(['general','fat-loss','strength','nutrition','habits']);
const statuses=new Set(['later','reference','next']);
const itemTypes=new Set(['answer','card','path']);
const idPattern=/^[a-z0-9-]{1,80}$/;
const now=()=>new Date().toISOString();

function cleanText(value,max,label){
 if(typeof value!=='string')throw new DomainError('INVALID_KNOWLEDGE_SAVE',`Choose a valid ${label}.`);
 const text=value.trim();if(text.length>max)throw new DomainError('INVALID_KNOWLEDGE_SAVE',`${label} is too long.`);return text;
}
function parse(row){return {...row,snapshot:JSON.parse(row.snapshot),version:Number(row.version)};}
function availableAnswer(id,editorial){return editorial.knowledgeNodes.find(item=>item.slug===id&&!publicationIssues(item,editorial.sources).length);}
export function resolveKnowledgeItem(type,id,editorial){
 if(!itemTypes.has(type)||!idPattern.test(id||''))return null;
 if(type==='answer'){
  const item=availableAnswer(id,editorial);if(!item)return null;
  return {item_type:'answer',item_id:item.slug,title:item.title,summary:item.quick,topic:item.topic,href:'/answers/'+item.slug,source_ids:[...new Set(item.claims.map(claim=>claim.source_id))],reviewed_at:item.reviewed_at};
 }
 if(type==='path'){
  const path=knowledgePaths.find(item=>item.id===id);if(!path)return null;
  const answers=path.slugs.map(slug=>availableAnswer(slug,editorial)).filter(Boolean);if(answers.length!==path.slugs.length)return null;
  return {item_type:'path',item_id:path.id,card_type:'path',title:path.label,summary:path.description,topic:path.topic,href:'/answers/'+answers[0].slug,slugs:[...path.slugs],answer_titles:answers.map(item=>item.title)};
 }
 const card=homepageKnowledgeCards.find(item=>item.id===id&&item.save_enabled);if(!card)return null;
 const related=card.related_ids.map(slug=>availableAnswer(slug,editorial)).filter(Boolean);const source=editorial.sources.find(item=>item.id===card.source_id);
 if(!related.length||!source)return null;
 return {item_type:'card',item_id:card.id,card_type:card.type,title:card.title,summary:card.summary,topic:card.topic,href:'/answers/'+related[0].slug,related_ids:related.map(item=>item.slug),source_id:source.id,source_title:source.title,location:card.location,fitrooted_explanation:card.fitrooted_explanation};
}
export async function listKnowledgeSaves(db,userId,editorial){
 const result=await db.prepare('SELECT id,item_type,item_id,collection_key,note,save_status,snapshot,version,created_at,updated_at FROM saved_knowledge WHERE user_id=? ORDER BY updated_at DESC,id DESC').bind(userId).all();
 return result.results.map(row=>({...parse(row),content_status:resolveKnowledgeItem(row.item_type,row.item_id,editorial)?'available':'unavailable'}));
}
export async function writeKnowledgeSave(db,userId,data,editorial){
 if(!data||typeof data!=='object')throw new DomainError('INVALID_KNOWLEDGE_SAVE','Review the item before saving.');
 const item=resolveKnowledgeItem(data.item_type,data.item_id,editorial);if(!item)throw new DomainError('KNOWLEDGE_UNAVAILABLE','This knowledge item is not currently published.',409);
 if(!collections.has(data.collection))throw new DomainError('INVALID_KNOWLEDGE_SAVE','Choose a valid collection.');
 if(!statuses.has(data.status))throw new DomainError('INVALID_KNOWLEDGE_SAVE','Choose a valid save status.');
 const note=cleanText(data.note??'',500,'note');if(note&&localScope(note))throw new DomainError('INVALID_KNOWLEDGE_NOTE','Keep notes to general learning and practical context. Do not include health information or body measurements.');const stamp=now();
 const existing=await db.prepare('SELECT id,item_type,item_id,collection_key,note,save_status,snapshot,version,created_at,updated_at FROM saved_knowledge WHERE user_id=? AND item_type=? AND item_id=?').bind(userId,data.item_type,data.item_id).first();
 if(existing){
  const current=parse(existing);if(data.expected_version===undefined&&current.collection_key===data.collection&&current.note===note&&current.save_status===data.status)return {...current,content_status:'available'};
  if(!Number.isInteger(data.expected_version)||data.expected_version!==current.version)throw new DomainError('KNOWLEDGE_SAVE_CHANGED','This saved item changed in another tab. Reload it before saving again.',409);
  const result=await db.prepare('UPDATE saved_knowledge SET collection_key=?,note=?,save_status=?,snapshot=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=?').bind(data.collection,note,data.status,JSON.stringify(item),stamp,current.id,userId,current.version).run();
  if(!result.meta?.changes)throw new DomainError('KNOWLEDGE_SAVE_CHANGED','This saved item changed in another tab. Reload it before saving again.',409);
 }else{
  const count=await db.prepare('SELECT COUNT(*) AS total FROM saved_knowledge WHERE user_id=?').bind(userId).first();if(Number(count?.total)>=100)throw new DomainError('KNOWLEDGE_SAVE_LIMIT','You can save up to 100 knowledge items. Remove one before adding another.',409);
  await db.prepare('INSERT INTO saved_knowledge(id,user_id,item_type,item_id,collection_key,note,save_status,snapshot,version,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,1,?,?)').bind(crypto.randomUUID(),userId,data.item_type,data.item_id,data.collection,note,data.status,JSON.stringify(item),stamp,stamp).run();
 }
 const row=await db.prepare('SELECT id,item_type,item_id,collection_key,note,save_status,snapshot,version,created_at,updated_at FROM saved_knowledge WHERE user_id=? AND item_type=? AND item_id=?').bind(userId,data.item_type,data.item_id).first();return {...parse(row),content_status:'available'};
}
export async function deleteKnowledgeSave(db,userId,data){
 if(!idPattern.test(data?.id||'')&&!/^[0-9a-f-]{20,50}$/i.test(data?.id||''))throw new DomainError('INVALID_KNOWLEDGE_SAVE','Choose a saved item.');
 if(!Number.isInteger(data.expected_version)||data.expected_version<1)throw new DomainError('INVALID_KNOWLEDGE_SAVE','Reload the saved item before removing it.');
 const result=await db.prepare('DELETE FROM saved_knowledge WHERE id=? AND user_id=? AND version=?').bind(data.id,userId,data.expected_version).run();
 if(!result.meta?.changes){const exists=await db.prepare('SELECT id FROM saved_knowledge WHERE id=? AND user_id=?').bind(data.id,userId).first();if(exists)throw new DomainError('KNOWLEDGE_SAVE_CHANGED','This saved item changed in another tab. Reload it before removing it.',409);}
 return {deleted:true};
}
