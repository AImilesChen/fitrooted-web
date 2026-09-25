import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {knowledgePolicyDefaults} from '../lib/knowledge-access.mjs';
import {publicationIssues} from '../lib/content-gate.mjs';
import {validateEditorialArticle} from '../lib/editorial-store.mjs';
import {enhancedArticleGuides} from '../lib/enhanced-article-guides.mjs';
import {assessKnowledgeLaunchStandard} from '../lib/knowledge-launch-standard.mjs';

const knownArticles=new Map(knowledgeNodes.map(article=>[article.slug,article]));
const knownSources=new Set(knowledgeNodes.flatMap(article=>article.claims.map(claim=>claim.source_id)));

export function auditStaticKnowledge(){
 const problems=[];
 const launchStandard={complete_answer:0,today_action:0,difficulty_adjustment:0};
 if(knownArticles.size!==31)problems.push(`Expected 31 distinct Knowledge answers, found ${knownArticles.size}.`);
 const policies=new Map(knowledgePolicyDefaults.map(item=>[item.article_slug,item]));
 for(const article of knowledgeNodes){
  try{validateEditorialArticle(article,article.slug,sources);}catch(error){problems.push(`${article.slug}: ${error.message}`);}
  for(const issue of publicationIssues(article,sources))problems.push(`${article.slug}: ${issue}`);
  const assessment=assessKnowledgeLaunchStandard(article,enhancedArticleGuides[article.slug]);
  for(const [criterion,passed] of Object.entries(assessment.results))if(passed)launchStandard[criterion]+=1;
  for(const issue of assessment.issues)problems.push(`${article.slug}: ${issue}`);
  if(!policies.has(article.slug))problems.push(`${article.slug}: no access policy.`);
  for(const section of article.sections)for(const claimId of section.claims||[]){
   if(!article.claims.some(claim=>claim.id===claimId))problems.push(`${article.slug}: section ${section.id} references missing claim ${claimId}.`);
  }
 }
 if(policies.size!==knownArticles.size)problems.push('Access policy count differs from the answer count.');
 return {problems,articles:knowledgeNodes.length,sources:knownSources.size,tiers:Object.fromEntries(['public','preview','member'].map(tier=>[tier,knowledgePolicyDefaults.filter(item=>item.access_tier===tier).length])),launchStandard};
}

export function auditRemoteKnowledge({articleHeads=[],sourceHeads=[],sourceControls=[],accessPolicies=[]}){
 const problems=[];
 for(const head of articleHeads.filter(item=>knownArticles.has(item.slug))){
  if(head.published_version_id)problems.push(`${head.slug}: a published D1 version would replace the revised repository answer.`);
  if(head.withdrawn)problems.push(`${head.slug}: D1 marks this answer withdrawn.`);
 }
 for(const head of sourceHeads.filter(item=>knownSources.has(item.source_id))){
  if(head.published_version_id)problems.push(`${head.source_id}: a published D1 source version needs comparison with this release.`);
 }
 for(const control of sourceControls.filter(item=>knownSources.has(item.source_id))){
  if(control.withdrawn)problems.push(`${control.source_id}: D1 marks this cited source withdrawn.`);
 }
 const defaults=new Map(knowledgePolicyDefaults.map(item=>[item.article_slug,item]));
 for(const policy of accessPolicies.filter(item=>knownArticles.has(item.article_slug))){
  const expected=defaults.get(policy.article_slug);
  if(policy.access_tier!==expected.access_tier||!!policy.trial_available!==!!expected.trial_available)problems.push(`${policy.article_slug}: D1 access policy differs from the reviewed ${expected.access_tier} setting.`);
 }
 return problems;
}

async function queryD1(account,token,databaseId,sql){
 const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/d1/database/${encodeURIComponent(databaseId)}/query`,{
  method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({sql}),signal:AbortSignal.timeout(30000)
 });
 const body=await response.json();
 if(!response.ok||!body.success||body.result?.[0]?.success===false)throw new Error(`D1 read-only query failed (HTTP ${response.status}; codes: ${(body.errors||[]).map(item=>item.code).join(',')||'none'}).`);
 return body.result?.[0]?.results||[];
}

async function main(){
 const local=auditStaticKnowledge();
 console.log(`Static Knowledge: ${local.articles} answers; ${local.sources} cited sources; access ${JSON.stringify(local.tiers)}; launch standard ${JSON.stringify(local.launchStandard)}.`);
 if(local.problems.length)throw new Error(local.problems.join('\n'));
 if(!process.argv.includes('--remote')){console.log('Local editorial acceptance passed. Remote D1 state was not checked.');return;}
 const account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
 if(!account||!token)throw new Error('Remote acceptance needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the execution environment.');
 const config=JSON.parse(await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 const databaseId=config.d1_databases.find(item=>item.binding==='DB')?.database_id;
 if(!databaseId)throw new Error('DB binding is missing from wrangler.jsonc.');
 const [articleHeads,sourceHeads,sourceControls,accessPolicies]=await Promise.all([
  queryD1(account,token,databaseId,'SELECT slug,published_version_id,withdrawn FROM editorial_heads'),
  queryD1(account,token,databaseId,'SELECT source_id,published_version_id FROM editorial_source_heads'),
  queryD1(account,token,databaseId,'SELECT source_id,withdrawn FROM editorial_source_controls'),
  queryD1(account,token,databaseId,'SELECT article_slug,access_tier,trial_available FROM knowledge_access_policies')
 ]);
 const problems=auditRemoteKnowledge({articleHeads,sourceHeads,sourceControls,accessPolicies});
 if(problems.length)throw new Error(`Remote release acceptance found ${problems.length} item(s):\n${problems.join('\n')}`);
 console.log('Remote D1 acceptance passed: no published overrides, withdrawals or access-policy drift for these 31 answers.');
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])main().catch(error=>{console.error(error.message);process.exitCode=1;});
