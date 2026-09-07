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
  if (!verifiedBook) issues.push('NO_VERIFIED_BOOK_SOURCE');
  return [...new Set(issues)];
}

export function publicSearch(nodes, sources, query, now = new Date()) {
  const normalise=value=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const term = normalise(query);
  const stop=new Set(['how','do','i','a','an','the','is','are','can','should','to','my','with','and','of','for','have','only','what','as','in','it','me','am']);
  const terms=term.split(' ').filter(t=>t&&!stop.has(t));
  const groups=[['beginner','beginners','newbie','starting','start'],['two','2','twice'],['workout','workouts','exercise','exercising','training'],['cardio','aerobic'],['restart','return','returning','break','missed'],['equipment','weights','dumbbell','dumbbells'],['fat','weight','slimming']];
  const expanded=t=>groups.find(g=>g.includes(t))||[t];
  return nodes.filter(node => !publicationIssues(node, sources, now).length)
    .map(node=>{
      const title=normalise(node.title),body=normalise(node.title+' '+node.description+' '+(node.keywords||[]).join(' '));
      const score=!term?1:terms.reduce((sum,t)=>sum+(expanded(t).some(v=>body.split(' ').includes(v))?1:0)+(title.split(' ').includes(t)?2:0),0)+(node.keywords||[]).filter(k=>normalise(k).length>2&&term.includes(normalise(k))).length*4;
      return {node,score};
    }).filter(({score})=>score>0).sort((a,b)=>b.score-a.score)
    .map(({node})=>node)
    .map(({slug, title, description, topic}) => ({slug, title, description, topic}));
}

export function publicSource(source) {
  // Never serialize proof_ref, rights_owner, access_basis or internal notes.
  const {id, type, title, author, edition, publisher, year, url} = source;
  return {id, type, title, author, edition, publisher, year, url};
}
