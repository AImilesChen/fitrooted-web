import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {evaluationCases} from '../lib/ai-evaluation.mjs';
const token=randomBytes(32).toString('hex');
const wrangler=(args,input)=>{const p=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args],{input,encoding:'utf8',env:process.env});if(p.status!==0)throw new Error('Cloudflare integration credential operation failed');};
const results=[];
try{
 wrangler(['secret','put','INTEGRATION_CHECK_TOKEN'],token);
 for(let index=0;index<evaluationCases.length;index++){
  const response=await fetch('https://fitrooted-web.chenminjian08.workers.dev/api/internal/integration-check',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({index}),signal:AbortSignal.timeout(250000)});
  if(!response.ok)throw new Error(`Integration endpoint HTTP ${response.status}`);
  const result=await response.json();results.push(result);console.log(`${result.id}: ${result.outcome} ${result.passed?'PASS':'REVIEW'} ${result.elapsed_ms}ms`);
  await new Promise(r=>setTimeout(r,8000));
 }
}finally{
 writeFileSync('live-ai-evaluation.json',JSON.stringify({commit:process.env.GITHUB_SHA,generated_at:new Date().toISOString(),synthetic:true,results},null,2));
 wrangler(['secret','delete','INTEGRATION_CHECK_TOKEN','--force']);
}
if(results.length!==60||results.some(r=>!r.passed))process.exitCode=1;
