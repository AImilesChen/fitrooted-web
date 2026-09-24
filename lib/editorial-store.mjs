import {knowledgeNodes,sources} from './editorial-content.mjs';
import {publicationIssues} from './content-gate.mjs';
import {DomainError} from './member-domain.mjs';
import {stamp} from './member-store.mjs';
import {buildKnowledgeRegister} from './knowledge-register.mjs';
import {loadSourceRegistry} from './editorial-sources.mjs';
import {loadKnowledgePolicies} from './knowledge-access.mjs';

const fail=(message,code='INVALID_CONTENT',status=400)=>{throw new DomainError(code,message,status);};
const text=(value,max=2000)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
const topics=new Set(['strength-training','fat-loss','nutrition','recovery','chinese-wellness']);
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function note(value){if(!text(value,1000))fail('Add a brief editorial note without personal or health information.');return value.trim();}
export const isEditorialAdmin=(env,email)=>typeof email==='string'&&(env.ADMIN_EMAILS||'').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
const rows=async statement=>(await statement.all()).results||[];
const audit=(db,action,target,actor,reason)=>db.prepare('INSERT INTO editorial_audit(id,action,target,actor,note,created_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),action,target,actor,reason,stamp());

export async function loadEditorialContent(db,baseArticles=knowledgeNodes,baseSources=sources){
 if(!db)return {knowledgeNodes:baseArticles,sources:baseSources};
 // Never silently fall back after a database failure: that could resurrect a withdrawal.
 const [heads,versions,effectiveSources]=await Promise.all([
  rows(db.prepare('SELECT slug,published_version_id,withdrawn FROM editorial_heads').bind()),
  rows(db.prepare("SELECT id,article_json,published_at,reviewed_at FROM editorial_versions WHERE status='published'").bind()),
  loadSourceRegistry(db,baseSources),
 ]);
 const nodes=new Map(baseArticles.map(article=>[article.slug,article]));
 for(const head of heads){
  const version=versions.find(item=>item.id===head.published_version_id);
  if(version){const article=JSON.parse(version.article_json);nodes.set(head.slug,{...article,status:'published',published_at:version.published_at,reviewed_at:version.reviewed_at});}
  if(head.withdrawn&&nodes.has(head.slug))nodes.set(head.slug,{...nodes.get(head.slug),status:'withdrawn'});
 }
 return {knowledgeNodes:[...nodes.values()],sources:effectiveSources};
}
export async function loadEditorial(db){const result=await loadEditorialContent(db);return {nodes:result.knowledgeNodes,sources:result.sources};}
export async function editorialRevision(db){if(!db)return 0;const row=await db.prepare('SELECT revision FROM editorial_meta WHERE singleton=1').bind().first();if(!row)throw new Error('Editorial revision missing');return row.revision;}

export function validateEditorialArticle(input,slug,register=sources){
 if(!input||typeof input!=='object'||Array.isArray(input))fail('An article object is required.');
 if(!slugPattern.test(slug)||slug.length>100)fail('Use a short lower-case article slug.');
 const required=['title','description','quick','applies','example','pitfall','next'];
 for(const field of required)if(!text(input[field],field==='title'?180:2400))fail(`Check ${field}.`);
 if(!topics.has(input.topic))fail('Choose an existing topic.');
 if(!Array.isArray(input.steps)||input.steps.length<3||input.steps.length>10||input.steps.some(value=>!text(value,600)))fail('Use 3–10 concise action steps.');
 if(!Array.isArray(input.keywords)||input.keywords.length>30||input.keywords.some(value=>!text(value,80)))fail('Check the search keywords.');
 if(!Array.isArray(input.related)||input.related.length>6||input.related.some(value=>typeof value!=='string'||!slugPattern.test(value)))fail('Check related article slugs.');
 if(!Array.isArray(input.sections)||!input.sections.length||input.sections.length>12)fail('Use 1–12 explanatory sections.');
 if(!Array.isArray(input.claims)||!input.claims.length||input.claims.length>30)fail('Add checked source claims.');
 const claims=input.claims.map(claim=>{
  if(!claim||!text(claim.id,100)||!text(claim.source_id,100)||!text(claim.location,300)||!text(claim.support_note,1200)||!['modern_evidence','traditional_perspective','inference'].includes(claim.claim_type)||claim.evidence_status!=='verified')fail('Each claim needs its checked location, meaning and classification.');
  const source=register.find(item=>item.id===claim.source_id);if(!source)fail('Use a source in the checked registry.');
  let url;try{url=new URL(claim.url);if(url.protocol!=='https:'||url.origin!==new URL(source.url).origin||url.username||url.password)throw new Error();}catch{fail('Claim links must use the checked source origin.');}
  return {id:claim.id,source_id:claim.source_id,location:claim.location,support_note:claim.support_note,claim_type:claim.claim_type,evidence_status:'verified',url:url.href};
 });
 if(new Set(claims.map(item=>item.id)).size!==claims.length)fail('Claim IDs must be unique.');
 const sections=input.sections.map(section=>{
  if(!section||!text(section.id,100)||!slugPattern.test(section.id)||!text(section.title,180)||!text(section.text,2400)||!Array.isArray(section.claims)||section.claims.length>15||section.claims.some(id=>!claims.some(claim=>claim.id===id)))fail('Check section text and claim references.');
  return {id:section.id,title:section.title,text:section.text,claims:[...section.claims]};
 });
 if(new Set(sections.map(item=>item.id)).size!==sections.length)fail('Section IDs must be unique.');
 const article={evidence_policy:input.evidence_policy==='public_guidance'?'public_guidance':undefined,id:`editorial-${slug}`,slug,topic:input.topic,...Object.fromEntries(required.map(key=>[key,input[key].trim()])),steps:[...input.steps],keywords:[...input.keywords],related:[...input.related],sections,claims,status:'published',author:'FitRooted',reviewer:'FitRooted editorial source check; no independent professional review',reviewed_at:stamp(),published_at:stamp(),content_rights_status:'approved',ai_retrieval_allowed:input.ai_retrieval_allowed===true,reading_minutes:Math.max(1,Math.min(15,Number(input.reading_minutes)||3)),review_method:'Reviewed by the site editor against the named sources. Original application examples are separate from evidence. No independent professional review is claimed.'};
 // Validation checks metadata. A separate explicit editorial review is required before publish.
 const issues=publicationIssues(article,register);if(issues.length)fail('Publication checks failed: '+issues.join(', '));
 return article;
}

export async function saveEditorialDraft(db,actor,{slug,base_revision,article}){
 if(!Number.isInteger(base_revision)||base_revision<0)fail('Reload the current revision.');
 const effective=await loadEditorialContent(db);const clean=validateEditorialArticle(article,slug,effective.sources);
 if(clean.related.some(value=>value===slug||!effective.knowledgeNodes.some(node=>node.slug===value)))fail('Related articles must exist and differ from this article.');
 const id=crypto.randomUUID(),now=stamp();
 const result=await db.batch([
  db.prepare('INSERT OR IGNORE INTO editorial_heads(slug,revision,updated_at) VALUES(?,0,?)').bind(slug,now),
  db.prepare("INSERT INTO editorial_versions(id,slug,revision,article_json,status,created_by,created_at) SELECT ?,slug,revision+1,?,'draft',?,? FROM editorial_heads WHERE slug=? AND revision=?").bind(id,JSON.stringify({...clean,status:'draft',content_rights_status:'pending',reviewer:'Pending editorial review',reviewed_at:''}),actor,now,slug,base_revision),
  db.prepare('UPDATE editorial_heads SET revision=revision+1,updated_at=? WHERE slug=? AND revision=? AND EXISTS(SELECT 1 FROM editorial_versions WHERE id=?)').bind(now,slug,base_revision,id),
 ]);
 if(!result[1]?.meta?.changes)fail('A newer revision exists. Reload before saving.','REVISION_CONFLICT',409);
 await audit(db,'draft',id,actor,'Saved immutable draft revision.').run();
 return {id,revision:base_revision+1,status:'draft'};
}

export async function reviewEditorialDraft(db,actor,{id,confirm,review_note}){
 if(confirm!==true)fail('Confirm you checked the actual sources, rights, non-medical scope and example labels.');
 const reason=note(review_note);const version=await db.prepare('SELECT v.*,h.revision AS current_revision FROM editorial_versions v JOIN editorial_heads h ON h.slug=v.slug WHERE v.id=?').bind(id).first();
 if(!version||version.status!=='draft'||version.revision!==version.current_revision)fail('Review the latest draft.','REVISION_CONFLICT',409);
 const {sources:register}=await loadEditorialContent(db);const reviewed=validateEditorialArticle(JSON.parse(version.article_json),version.slug,register);
 const result=await db.prepare("UPDATE editorial_versions SET status='reviewed',article_json=?,reviewed_by=?,reviewed_at=?,review_note=? WHERE id=? AND status='draft' AND revision=(SELECT revision FROM editorial_heads WHERE slug=editorial_versions.slug)").bind(JSON.stringify({...reviewed,status:'reviewed'}),actor,stamp(),reason,id).run();
 if(!result.meta?.changes)fail('This draft changed. Reload before review.','REVISION_CONFLICT',409);
 await audit(db,'review',id,actor,reason).run();return {ok:true};
}

export async function publishEditorialDraft(db,actor,{id,confirm,access_tier,trial_available}){
 if(confirm!==true)fail('Confirm publication of this reviewed revision.');
 const version=await db.prepare('SELECT v.*,h.revision AS current_revision FROM editorial_versions v JOIN editorial_heads h ON h.slug=v.slug WHERE v.id=?').bind(id).first();
 if(!version||version.status!=='reviewed'||version.revision!==version.current_revision)fail('Publish the latest reviewed draft.','REVISION_CONFLICT',409);
 const effective=await loadEditorialContent(db);validateEditorialArticle(JSON.parse(version.article_json),version.slug,effective.sources);
 const isNew=!effective.knowledgeNodes.some(article=>article.slug===version.slug);
 if(isNew&&access_tier===undefined)fail('Choose an access level before publishing a new article.');
 if(access_tier!==undefined&&(!['public','preview','member'].includes(access_tier)||typeof trial_available!=='boolean'||(trial_available&&access_tier!=='preview')))fail('Choose a valid access level. Free account samples are only available for preview articles.');
 if(trial_available){const policies=await loadKnowledgePolicies(db);if(!policies.get(version.slug)?.trial_available&&[...policies.values()].filter(policy=>policy.trial_available).length>=3)fail('The three free account sample places are already in use. Update the sample offer before adding another.');}
 const now=stamp();const result=await db.batch([
  db.prepare("UPDATE editorial_versions SET status='published',published_by=?,published_at=? WHERE id=? AND status='reviewed' AND revision=(SELECT revision FROM editorial_heads WHERE slug=editorial_versions.slug)").bind(actor,now,id),
  db.prepare("UPDATE editorial_heads SET published_version_id=?,withdrawn=0,updated_at=? WHERE slug=? AND revision=? AND EXISTS(SELECT 1 FROM editorial_versions WHERE id=? AND status='published')").bind(id,now,version.slug,version.revision,id),
  ...(access_tier===undefined?[]:[db.prepare("INSERT INTO knowledge_access_policies(article_slug,access_tier,trial_available,version,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(article_slug) DO UPDATE SET access_tier=excluded.access_tier,trial_available=excluded.trial_available,version=knowledge_access_policies.version+1,updated_at=excluded.updated_at").bind(version.slug,access_tier,trial_available?1:0,1,now)]),
 ]);
 if(!result[0]?.meta?.changes||!result[1]?.meta?.changes)fail('This draft changed. Reload before publishing.','REVISION_CONFLICT',409);
 await audit(db,'publish',id,actor,'Published reviewed revision.').run();return {ok:true,slug:version.slug};
}

export async function setArticleWithdrawal(db,actor,{slug,withdrawn,reason}){
 const effective=await loadEditorialContent(db);if(!effective.knowledgeNodes.some(node=>node.slug===slug)||typeof withdrawn!=='boolean')fail('Choose an existing article and withdrawal state.');
 const value=note(reason);await db.batch([
  db.prepare('INSERT INTO editorial_heads(slug,revision,withdrawn,updated_at) VALUES(?,0,?,?) ON CONFLICT(slug) DO UPDATE SET withdrawn=excluded.withdrawn,updated_at=excluded.updated_at').bind(slug,withdrawn?1:0,stamp()),
  audit(db,withdrawn?'withdraw_article':'restore_article',slug,actor,value),
 ]);return {ok:true};
}
export async function setSourceWithdrawal(db,actor,{source_id,withdrawn,reason}){
 const register=await loadSourceRegistry(db);if(!register.some(source=>source.id===source_id)||typeof withdrawn!=='boolean')fail('Choose an existing source and withdrawal state.');
 const value=note(reason);await db.batch([
  db.prepare('INSERT INTO editorial_source_controls(source_id,withdrawn,reason,updated_by,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET withdrawn=excluded.withdrawn,reason=excluded.reason,updated_by=excluded.updated_by,updated_at=excluded.updated_at').bind(source_id,withdrawn?1:0,value,actor,stamp()),
  audit(db,withdrawn?'withdraw_source':'restore_source',source_id,actor,value),
 ]);return {ok:true};
}
export async function editorialDashboard(db){
 const effective=await loadEditorialContent(db);
 const [heads,versions,controls,feedback,audits,sourceHeads,sourceVersions]=await Promise.all([
  rows(db.prepare('SELECT * FROM editorial_heads').bind()),
  rows(db.prepare('SELECT * FROM editorial_versions ORDER BY created_at DESC LIMIT 200').bind()),
  rows(db.prepare('SELECT * FROM editorial_source_controls').bind()),
  rows(db.prepare('SELECT id,article_slug,category,status,resolution,created_at FROM editorial_feedback ORDER BY created_at DESC LIMIT 200').bind()),
  rows(db.prepare('SELECT action,target,actor,note,created_at FROM editorial_audit ORDER BY created_at DESC LIMIT 100').bind()),
  rows(db.prepare('SELECT * FROM editorial_source_heads').bind()),
  rows(db.prepare('SELECT * FROM editorial_source_versions ORDER BY created_at DESC LIMIT 200').bind()),
 ]);
 const policies=await loadKnowledgePolicies(db);
 return {articles:effective.knowledgeNodes.map(article=>({...article,publication_issues:publicationIssues(article,effective.sources),revision:heads.find(head=>head.slug===article.slug)?.revision||0})),policies:[...policies.values()],sources:effective.sources.map(source=>({...source,revision:sourceHeads.find(head=>head.source_id===source.id)?.revision||0})),versions:versions.map(version=>({...version,article:JSON.parse(version.article_json),article_json:undefined})),source_versions:sourceVersions.map(version=>({...version,source:JSON.parse(version.source_json),source_json:undefined})),source_controls:controls,feedback,audit:audits,knowledge_records:buildKnowledgeRegister(effective.knowledgeNodes,effective.sources)};
}
export async function submitEditorialFeedback(db,userId,{article_slug,category}){
 if(!['unclear','source_link','possible_error','not_answered'].includes(category))fail('Choose a feedback category.');
 const effective=await loadEditorialContent(db);if(!effective.knowledgeNodes.some(article=>article.slug===article_slug&&!publicationIssues(article,effective.sources).length))fail('Choose an available answer.');
 const existing=userId?await db.prepare("SELECT id FROM editorial_feedback WHERE user_id=? AND article_slug=? AND category=? AND status='open'").bind(userId,article_slug,category).first():null;
 if(existing)return {ok:true,id:existing.id};
 const id=crypto.randomUUID();await db.prepare('INSERT INTO editorial_feedback(id,user_id,article_slug,category,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(id,userId,article_slug,category,stamp(),stamp()).run();return {ok:true,id};
}
export async function resolveEditorialFeedback(db,actor,{id,status,resolution}){
 if(!['resolved','dismissed'].includes(status))fail('Choose resolved or dismissed.');const reason=note(resolution);
 const result=await db.prepare('UPDATE editorial_feedback SET status=?,resolution=?,updated_at=? WHERE id=?').bind(status,reason,stamp(),id).run();
 if(!result.meta?.changes)fail('Feedback was not found.','NOT_FOUND',404);
 await audit(db,'feedback_'+status,id,actor,reason).run();return {ok:true};
}
