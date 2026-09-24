import {publicationIssues,publicSource} from './content-gate.mjs';
import {subscriptionEntitlement} from './payments.mjs';

export const knowledgePolicyDefaults=Object.freeze([
 {article_slug:'getting-started',access_tier:'public',trial_available:false},
 {article_slug:'strength-and-cardio',access_tier:'preview',trial_available:true},
 {article_slug:'two-days-a-week',access_tier:'preview',trial_available:true},
 {article_slug:'home-equipment',access_tier:'preview',trial_available:false},
 {article_slug:'balanced-meals',access_tier:'preview',trial_available:true},
 {article_slug:'restart-after-break',access_tier:'preview',trial_available:false},
 {article_slug:'realistic-fat-loss',access_tier:'member',trial_available:false},
 {article_slug:'staying-consistent',access_tier:'public',trial_available:false},
 {article_slug:'short-workouts',access_tier:'public',trial_available:false},
 {article_slug:'walking-start',access_tier:'public',trial_available:false},
 {article_slug:'measure-effort',access_tier:'preview',trial_available:false},
 {article_slug:'busy-week',access_tier:'public',trial_available:false},
 {article_slug:'exercise-buddy',access_tier:'preview',trial_available:false},
 {article_slug:'track-without-weight',access_tier:'preview',trial_available:false},
 {article_slug:'food-labels',access_tier:'public',trial_available:false},
 {article_slug:'progress-gradually',access_tier:'member',trial_available:false},
 {article_slug:'choose-enjoyable-exercise',access_tier:'preview',trial_available:false},
 {article_slug:'warm-up-cool-down',access_tier:'preview',trial_available:false},
 {article_slug:'stretching-role',access_tier:'member',trial_available:false},
 {article_slug:'desk-movement-breaks',access_tier:'preview',trial_available:false},
 {article_slug:'beginner-tai-chi',access_tier:'preview',trial_available:false},
 {article_slug:'qigong-basics',access_tier:'public',trial_available:false},
 {article_slug:'wellness-in-routine',access_tier:'member',trial_available:false},
 {article_slug:'wellness-baduanjin',access_tier:'preview',trial_available:false},
 {article_slug:'wellness-class-check',access_tier:'preview',trial_available:false},
 {article_slug:'wellness-short-break',access_tier:'public',trial_available:false},
 {article_slug:'wellness-desk-prompts',access_tier:'preview',trial_available:false},
 {article_slug:'wellness-evening-routine',access_tier:'preview',trial_available:false},
 {article_slug:'wellness-meal-building',access_tier:'public',trial_available:false},
 {article_slug:'wellness-soups-rice',access_tier:'preview',trial_available:false},
 {article_slug:'wellness-meal-prep',access_tier:'member',trial_available:false},
]);
const defaultMap=()=>new Map(knowledgePolicyDefaults.map(item=>[item.article_slug,item]));

export async function loadKnowledgePolicies(db){
 const policies=defaultMap();
 if(!db)return policies;
 try{
  const rows=await db.prepare('SELECT article_slug,access_tier,trial_available FROM knowledge_access_policies').bind().all();
  for(const row of rows.results||[])if(['public','preview','member'].includes(row.access_tier))policies.set(row.article_slug,{article_slug:row.article_slug,access_tier:row.access_tier,trial_available:!!row.trial_available});
 }catch{/* Static defaults keep content safely gated until the migration is present. */}
 return policies;
}
export async function knowledgeViewer(db,user,now=new Date()){
 if(!user)return {status:'guest'};
 if(!user.adult_confirmed_at)return {status:'setup'};
 const entitlement=await subscriptionEntitlement(db,user.id,now);
 if(entitlement.active)return {status:'member',plan:entitlement.plan};
 const previous=await db.prepare('SELECT id FROM subscriptions WHERE user_id=? LIMIT 1').bind(user.id).first();
 return {status:previous?'expired':'trial'};
}

// Newly published articles must never become free because an access policy was omitted.
const policyFor=(slug,policies)=>policies.get(slug)||{article_slug:slug,access_tier:'member',trial_available:false};
const fullAccess=(policy,viewer)=>policy.access_tier==='public'||viewer.status==='member'||(viewer.status==='trial'&&policy.access_tier==='preview'&&policy.trial_available);
const safeBase=(node,policy,viewer)=>({
 id:node.id,slug:node.slug,topic:node.topic,title:node.title,description:node.description,
 quick:policy.access_tier==='member'?undefined:node.quick,related:node.related,keywords:node.keywords,
 reading_minutes:node.reading_minutes,author:node.author,reviewed_at:node.reviewed_at,published_at:node.published_at,
 status:node.status,content_rights_status:node.content_rights_status,ai_retrieval_allowed:node.ai_retrieval_allowed,
 evidence_policy:node.evidence_policy,publication_ready:true,access_tier:policy.access_tier,access_state:'locked',viewer_status:viewer.status,
 trial_available:policy.trial_available,source_count:new Set(node.claims.map(claim=>claim.source_id)).size,
});

export function projectKnowledge(editorial,viewer={status:'guest'},policies=defaultMap()){
 const available=editorial.knowledgeNodes.filter(node=>!publicationIssues(node,editorial.sources).length);
 const nodes=available.map(node=>{
  const policy=policyFor(node.slug,policies);
  if(fullAccess(policy,viewer))return {...node,publication_ready:true,access_tier:policy.access_tier,access_state:'full',viewer_status:viewer.status,trial_available:policy.trial_available,source_count:new Set(node.claims.map(claim=>claim.source_id)).size,source_ids:[...new Set(node.claims.map(claim=>claim.source_id))]};
  const first=node.claims[0],source=editorial.sources.find(item=>item.id===first?.source_id);
  return {...safeBase(node,policy,viewer),source_ids:source?[source.id]:[],source_preview:source?{...publicSource(source),support_note:policy.access_tier==='preview'?first.support_note:undefined}:null};
 });
 const sourceIds=new Set(nodes.flatMap(node=>node.source_ids||[]));
 return {knowledgeNodes:nodes,sources:editorial.sources.filter(source=>sourceIds.has(source.id)).map(source=>({...publicSource(source),displayType:source.displayType,checked_at:source.checked_at,rights_status:'approved',usage_scope:['public_explanation']}))};
}
