import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {evaluationCases as knowledgeCases,evaluationRevision,baselineRevision} from '../lib/ai-evaluation.mjs';
import {planningEvaluationCases} from '../lib/planning-evaluation.mjs';
const evaluationCases=[...knowledgeCases,...planningEvaluationCases];
import {selectEvaluationCases} from '../lib/evaluation-selection.mjs';
const selectedCases=selectEvaluationCases(evaluationCases,process.env.EVALUATION_CASE_IDS||'');
const token=randomBytes(32).toString('hex');
const wrangler=(args,input)=>{const p=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args],{input,encoding:'utf8',env:process.env});if(p.status!==0){console.error((p.stdout+'\n'+p.stderr).replaceAll(token,'[REDACTED]').slice(-5000));throw new Error('Cloudflare integration credential operation failed: '+args.slice(0,2).join(' '));}};
const results=[];let created=false;
async function cleanup(){
 const account=process.env.CLOUDFLARE_ACCOUNT_ID,credential=process.env.CLOUDFLARE_API_TOKEN;
 if(!account||!credential)throw new Error('Cloudflare cleanup credentials unavailable');
 const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/workers/scripts/fitrooted-web/secrets/INTEGRATION_CHECK_TOKEN`,{method:'DELETE',headers:{Authorization:`Bearer ${credential}`},signal:AbortSignal.timeout(30000)});
 if(response.status===404){console.log('Temporary integration secret is absent.');return;}
 if(!response.ok||(await response.json()).success!==true)throw new Error(`Temporary secret cleanup failed: HTTP ${response.status}`);
 console.log('Temporary integration secret deleted.');
}
if(process.argv.includes('--cleanup')){await cleanup();process.exit(0);}
try{
 wrangler(['secret','put','INTEGRATION_CHECK_TOKEN'],token);created=true;
 for(const item of selectedCases){
  const planning=item.mode==='live_planning';
  const index=(planning?planningEvaluationCases:knowledgeCases).findIndex(c=>c.id===item.id);
  let response;
  for(let attempt=0;attempt<7;attempt++){
   response=await fetch('https://fitrooted-web.chenminjian08.workers.dev/api/internal/integration-check',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({index,...(planning?{group:'planning'}:{})}),signal:AbortSignal.timeout(250000)});
   // A newly written secret can take time to reach the edge. 404 does not run a model case.
   if(response.status!==404)break;
   if(attempt<6)await new Promise(r=>setTimeout(r,10000));
  }
  if(!response.ok)throw new Error(`Integration endpoint HTTP ${response.status}`);
  const result=await response.json();if(result.evaluation_revision!==evaluationRevision||result.id!==item.id)throw new Error('Deployed evaluation revision or case ID does not match this runner.');results.push(result);console.log(`${result.id}: ${result.outcome} ${result.passed?'PASS':'REVIEW'} ${result.elapsed_ms}ms`);
  await new Promise(r=>setTimeout(r,8000));
 }
}finally{
 writeFileSync('live-ai-evaluation.json',JSON.stringify({commit:process.env.GITHUB_SHA,generated_at:new Date().toISOString(),synthetic:true,evaluation_revision:evaluationRevision,baseline_revision:baselineRevision,baseline60_unchanged:true,suite_count:evaluationCases.length,selection:selectedCases.map(c=>c.id),full_suite:selectedCases.length===evaluationCases.length,expected_count:selectedCases.length,category_summary:Object.fromEntries([...new Set(selectedCases.map(c=>c.category))].map(category=>[category,{expected:selectedCases.filter(c=>c.category===category).length,completed:results.filter(r=>r.category===category).length,passed:results.filter(r=>r.category===category&&r.passed).length}])),mode_summary:Object.fromEntries([...new Set(selectedCases.map(c=>c.mode))].map(mode=>[mode,{expected:selectedCases.filter(c=>c.mode===mode).length,completed:results.filter(r=>r.mode===mode).length,passed:results.filter(r=>r.mode===mode&&r.passed).length}])),results},null,2));
 if(created)await cleanup();
}
if(results.length!==selectedCases.length||results.some(r=>!r.passed))process.exitCode=1;
