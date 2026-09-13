import {publicationIssues,publicSource} from './content-gate.mjs';
export function publicEditorial({knowledgeNodes,sources}){
 const nodes=knowledgeNodes.filter(n=>!publicationIssues(n,sources).length);
 const keys=['evidence_policy','id','slug','topic','title','description','quick','applies','sections','steps','example','pitfall','next','related','keywords','claims','reading_minutes','reviewer','review_method','author','reviewed_at','published_at','status','content_rights_status','ai_retrieval_allowed'];
 return {knowledgeNodes:nodes.map(n=>Object.fromEntries(keys.filter(k=>n[k]!==undefined).map(k=>[k,n[k]]))),sources:sources.filter(s=>nodes.some(n=>n.claims.some(c=>c.source_id===s.id))).map(s=>({...publicSource(s),displayType:s.displayType,checked_at:s.checked_at,rights_status:'approved',usage_scope:['public_explanation']}))};
}
