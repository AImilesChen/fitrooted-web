/** Publication metadata checks; these do not replace human fact/rights review. */
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
export function publicationIssues(node, sources, now = new Date()) {
  const issues = [];
  if (node.status !== 'published') issues.push('NOT_PUBLISHED');
  for (const key of ['id', 'slug', 'title', 'description', 'author', 'reviewer', 'reviewed_at', 'published_at']) {
    if (!nonempty(node[key])) issues.push('MISSING_' + key.toUpperCase());
  }
  for (const key of ['reviewed_at', 'published_at']) {
    const time = Date.parse(node[key]);
    if (!Number.isFinite(time) || time > now.getTime()) issues.push('INVALID_' + key.toUpperCase());
  }
  if (node.content_rights_status !== 'approved') issues.push('CONTENT_RIGHTS_UNAPPROVED');
  const claims = Array.isArray(node.claims) ? node.claims : [];
  if (!claims.length) issues.push('NO_CLAIMS');
  let verifiedBook = false;
  for (const claim of claims) {
    const source = sources.find(s => s.id === claim.source_id);
    if (!source || source.rights_status !== 'approved' || source.withdrawn_at ||
        !source.usage_scope?.includes('public_explanation') ||
        (source.expiry && (!Number.isFinite(Date.parse(source.expiry)) || Date.parse(source.expiry) <= now.getTime()))) {
      issues.push('SOURCE_UNAVAILABLE'); continue;
    }
    if (!nonempty(source.title) || !nonempty(source.author) || !nonempty(source.edition)) issues.push('INCOMPLETE_SOURCE');
    if (claim.evidence_status !== 'verified' || !nonempty(claim.location) || !nonempty(claim.support_note)) issues.push('UNVERIFIED_CLAIM');
    if (!['modern_evidence', 'traditional_perspective', 'inference'].includes(claim.claim_type)) issues.push('UNCLASSIFIED_CLAIM');
    if (source.type === 'book' && claim.evidence_status === 'verified' && nonempty(claim.location)) verifiedBook = true;
  }
  const publicGuidance=node.evidence_policy==='public_guidance'&&claims.length>0&&claims.every(c=>sources.some(s=>s.id===c.source_id&&s.type==='official_guidance'));
  if (!verifiedBook&&!publicGuidance) issues.push('NO_VERIFIED_BOOK_SOURCE');
  return [...new Set(issues)];
}

const normalise=value=>(typeof value==='string'?value:'').toLowerCase().replace(/['’]/g,'').replace(/\b(?:give|giving|given) up\b/g,'consistency').replace(/\bwork(?:ing)? out\b/g,'workout').replace(/\bhealthy meals?\b/g,'balanced meal').replace(/[^a-z0-9]+/g,' ').trim();
// Grammar words must not turn an unsupported question into an apparent answer.
// Preserve meaningful qualifiers such as nearby, sleep, calories and timing.
const stopWords=new Set('how do does did i a an the is are was were be been can could should would will to my with and or of for have has had only what as in it me am at on from by about that this these those when where which who why before after than then much many most more less some any really very want wants need needs please tell explain find help get gets go make but never not no just there your you we our fit into use using lack lacking without know knows dont doesnt cant wont im ive its thats whats worth doing include'.split(' '));
const synonymGroups=[['beginner','beginners','newbie','starting','start','begin','beginning'],['two','2','twice'],['five','5'],['ten','10'],['day','days'],['week','weeks','weekly'],['weekend','weekends'],['minute','minutes'],['exercise','exercises','workout','workouts','exercising','training','train'],['move','moving','movement'],['cardio','aerobic'],['restart','return','returning','break','missed'],['equipment','weights','dumbbell','dumbbells'],['fat','weight','slimming'],['consistent','consistency','consistently','stick','sticking'],['keep','keeps','keeping'],['stay','stays','staying'],['difficulty','difficult','hard','struggle','struggles','struggling'],['walk','walking','walks'],['food','foods','eat','eating','meal','meals']];
const synonymMap=new Map(synonymGroups.flatMap(group=>group.map(word=>[word,group[0]])));
const canonicalWord=word=>synonymMap.get(word)||(word.length>4&&word.endsWith('s')&&!word.endsWith('ss')?word.slice(0,-1):word);
const tokens=value=>[...new Set(normalise(value).split(' ').filter(word=>word&&!stopWords.has(word)).map(canonicalWord))];
const broadWords=new Set(['exercise','fitness','activity','routine','plan','useful','good','best','easy','simple','practical','everyday','stay','difficulty']);
// Difficulty and continuation describe many tasks; their presence should not
// outweigh the specific topic, nor count as evidence for an unrelated answer.
const taskModifiers=new Set(['stay','difficulty']);
const weight=word=>taskModifiers.has(word)?0.1:broadWords.has(word)?0.2:1;
const project=({slug,title,description,topic})=>({slug,title,description,topic});

function rankSearch(nodes,sources,query,now){
 const term=normalise(query),terms=tokens(query),available=nodes.filter(node=>node.publication_ready===true||!publicationIssues(node,sources,now).length);
 if(!term)return available.map(node=>({node,direct:true,score:1,matchedSpecific:1}));
 if(!terms.length)return [];
 const total=terms.reduce((sum,word)=>sum+weight(word),0),specific=terms.filter(word=>!broadWords.has(word));
 return available.map(node=>{
  const title=new Set(tokens(node.title)),keywords=new Set(tokens((node.keywords||[]).join(' '))),body=new Set(tokens(node.title+' '+node.description+' '+(node.keywords||[]).join(' ')));
  const matched=terms.filter(word=>body.has(word)),matchedSpecific=matched.filter(word=>!broadWords.has(word)).length;
  const coverage=matched.reduce((sum,word)=>sum+weight(word),0)/total;
  const titleScore=terms.reduce((sum,word)=>sum+(title.has(word)?weight(word)*2:0),0);
  const keywordScore=terms.reduce((sum,word)=>sum+(keywords.has(word)?weight(word):0),0);
  // A phrase improves ranking only after coverage qualifies; it cannot excuse
  // missing the substantive question (e.g. an exercise page about no calories).
  const phrases=(node.keywords||[]).filter(phrase=>normalise(phrase).split(' ').length>1&&tokens(phrase).length>0&&(' '+term+' ').includes(' '+normalise(phrase)+' ')).length;
  const exactKeywordMatches=(node.keywords||[]).filter(phrase=>tokens(phrase).some(word=>!broadWords.has(word))&&(' '+term+' ').includes(' '+normalise(phrase)+' ')).length;
  const direct=coverage>=0.72&&(specific.length?matchedSpecific>0:titleScore>0||keywordScore>0);
  return {node,direct,score:coverage*10+titleScore+keywordScore+phrases*2+Math.min(exactKeywordMatches,3),matchedSpecific,matched:matched.length};
 }).filter(item=>item.matched>0).sort((a,b)=>b.score-a.score);
}
/** Closely matching reading only. This remains lexical search, not an AI answer. */
export function publicSearch(nodes,sources,query,now=new Date()){
 return rankSearch(nodes,sources,query,now).filter(item=>item.direct).map(item=>project(item.node));
}
/** Weaker topical matches are explicitly separate and never used as AI evidence. */
export function relatedSearch(nodes,sources,query,now=new Date()){
 if(!normalise(query))return [];
 return rankSearch(nodes,sources,query,now).filter(item=>!item.direct&&item.matchedSpecific>0).slice(0,6).map(item=>project(item.node));
}

export function publicSource(source) {
  // Never serialize proof_ref, rights_owner, access_basis or internal notes.
  const {id, type, title, author, edition, publisher, year, url} = source;
  return {id, type, title, author, edition, publisher, year, url};
}
