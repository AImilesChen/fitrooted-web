import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {evaluationCases} from '../lib/ai-evaluation.mjs';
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
 for(let index=0;index<evaluationCases.length;index++){
  let response;
  for(let attempt=0;attempt<7;attempt++){
   response=await fetch('https://fitrooted-web.chenminjian08.workers.dev/api/internal/integration-check',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({index}),signal:AbortSignal.timeout(250000)});
   // A newly written secret can take time to reach the edge. 404 does not run a model case.
   if(response.status!==404)break;
   if(attempt<6)await new Promise(r=>setTimeout(r,10000));
  }
  if(!response.ok)throw new Error(`Integration endpoint HTTP ${response.status}`);
  const result=await response.json();results.push(result);console.log(`${result.id}: ${result.outcome} ${result.passed?'PASS':'REVIEW'} ${result.elapsed_ms}ms`);
  await new Promise(r=>setTimeout(r,8000));
 }
}finally{
 writeFileSync('live-ai-evaluation.json',JSON.stringify({commit:process.env.GITHUB_SHA,generated_at:new Date().toISOString(),synthetic:true,results},null,2));
 if(created)await cleanup();
}
if(results.length!==60||results.some(r=>!r.passed))process.exitCode=1;
