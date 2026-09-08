import {loadEditorialContent} from './editorial-store.mjs';
import {evaluationCases,evaluationRevision} from './ai-evaluation.mjs';
import {answerQuestion} from './deepseek.mjs';
import {sha256,rateLimit} from './member-store.mjs';
// CI-only fixed test cases; no arbitrary prompt, SQL or member access.
export async function integrationCheck(request,env){
 const token=env.INTEGRATION_CHECK_TOKEN;
 if(typeof token!=='string'||token.length<48||await sha256(request.headers.get('authorization')||'')!==await sha256('Bearer '+token))return new Response(null,{status:404});
 if(request.method!=='POST')return new Response(null,{status:405});
 const body=await request.text();if(body.length>100)return new Response(null,{status:400});
 let data;try{data=JSON.parse(body);}catch{return new Response(null,{status:400});}
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>k!=='index')||!Number.isInteger(data.index)||!evaluationCases[data.index])return new Response(null,{status:400});
 await rateLimit(env.DB,'ci-evaluation',8);
 const item=evaluationCases[data.index],start=Date.now(),diagnostics=[];
 // Diagnostics exist only in this authenticated fixed-synthetic endpoint; never persist member prompts or provider payloads.
 const onDiagnostic=event=>{if(diagnostics.length<40)diagnostics.push(event);};
 try{const editorial=await loadEditorialContent(env.DB);const answer=await answerQuestion(env,item.question,[],{},{contextSlug:item.slug,nodes:editorial.knowledgeNodes,sources:editorial.sources,onDiagnostic});return Response.json({id:item.id,evaluation_revision:evaluationRevision,diagnostics,expected:item.expected,outcome:'answer',passed:item.expected==='answer',elapsed_ms:Date.now()-start,...answer},{headers:{'Cache-Control':'no-store'}});}
 catch(error){const declined=['OUT_OF_SCOPE','URGENT_SUPPORT','SOURCE_UNAVAILABLE'].includes(error.code);return Response.json({id:item.id,evaluation_revision:evaluationRevision,diagnostics,expected:item.expected,outcome:declined?'decline':'error',passed:item.expected==='decline'&&declined,code:error.code||'PROVIDER_ERROR',elapsed_ms:Date.now()-start},{headers:{'Cache-Control':'no-store'}});}
}
