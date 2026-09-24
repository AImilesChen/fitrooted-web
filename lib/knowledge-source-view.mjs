// Presentation helpers only. The claim/source records remain unchanged for
// editorial checks, AI retrieval and the public source index.
export function groupArticleSources(article,sources){
 const byId=new Map(sources.map(source=>[source.id,source]));
 const groups=new Map();
 for(const claim of article.claims||[]){
  const source=byId.get(claim.source_id);
  if(!source)continue;
  if(!groups.has(source.id))groups.set(source.id,{source,claims:[]});
  groups.get(source.id).claims.push(claim);
 }
 return [...groups.values()];
}

export function groupSourceUses(sourceRecord){
 const groups=new Map();
 for(const claim of sourceRecord.claims||[]){
  if(!groups.has(claim.answerSlug))groups.set(claim.answerSlug,{slug:claim.answerSlug,title:claim.answerTitle,claims:[]});
  groups.get(claim.answerSlug).claims.push(claim);
 }
 return [...groups.values()];
}

export function claimPresentationLabel(claim){
 if(claim.claim_type==='inference')return 'FitRooted application';
 if(claim.claim_type==='traditional_perspective')return 'Cultural context';
 return 'Supported by the source';
}
