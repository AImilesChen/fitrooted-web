import {knowledgeNodes,sources} from './editorial-content.mjs';
import {publicationIssues} from './content-gate.mjs';

// A knowledge record is a concrete explanatory section, not a duplicate article,
// search keyword or invented book extract. Public articles group these records.
// This register intentionally does not label AI comparison as human approval.
export function buildKnowledgeRegister(articles=knowledgeNodes,register=sources,now=new Date()) {
 return articles.flatMap(article=>(article.sections||[]).map(section=>{
  const claims=(section.claims||[]).map(id=>article.claims.find(claim=>claim.id===id)).filter(Boolean);
  const issues=publicationIssues(article,register,now);
  if(!claims.length)issues.push('SECTION_WITHOUT_EVIDENCE');
  if(claims.length!==(section.claims||[]).length)issues.push('SECTION_CLAIM_MISSING');
  return {
   id:`${article.slug}:${section.id}`,article_slug:article.slug,article_url:`/answers/${article.slug}#${section.id}`,
   title:section.title,question:article.title,topic:article.topic,text:section.text,
   claims:claims.map(claim=>({...claim,source_title:register.find(source=>source.id===claim.source_id)?.title||'Unavailable source'})),
   evidence_classes:[...new Set(claims.map(claim=>claim.claim_type))],
   review_status:issues.length?'unavailable':article.review_method?.startsWith('Reviewed by the site editor')?'site_editor_reviewed':'source_compared_by_ai',
   independent_professional_review:false,reviewed_at:article.reviewed_at,
   review_method:article.review_method,
   public_eligible:issues.length===0,ai_eligible:issues.length===0&&article.ai_retrieval_allowed===true,
   issues:[...new Set(issues)],
  };
 }));
}
export const knowledgeRegister=buildKnowledgeRegister();
export const contentCoverage={
 public_answers:knowledgeNodes.filter(node=>!publicationIssues(node,sources).length).length,
 core_answers:knowledgeNodes.filter(node=>node.topic!=='chinese-wellness'&&!publicationIssues(node,sources).length).length,
 wellness_answers:knowledgeNodes.filter(node=>node.topic==='chinese-wellness'&&!publicationIssues(node,sources).length).length,
 evidence_records:knowledgeRegister.filter(node=>node.public_eligible).length,
 independent_professionally_reviewed:0,
};
