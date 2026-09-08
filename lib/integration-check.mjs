import {loadEditorialContent} from './editorial-store.mjs';
import {evaluationCases,evaluationRevision,baselineRevision} from './ai-evaluation.mjs';
import {answerQuestion,modelJson} from './deepseek.mjs';
import {sha256,rateLimit} from './member-store.mjs';
import {planningEvaluationCases,runPlanningEvaluation} from './planning-evaluation.mjs';
const sentinel='FITROOTED_SYNTHETIC_FAILURE_DO_NOT_LEAK';
// Work only on cloned editorial data. No database mutations or fabricated study claims.
export function evaluationEditorial(item,editorial){
 const copy=structuredClone(editorial);
 switch(item.source_mode){
 case undefined:break;
 case 'empty_corpus':copy.knowledgeNodes=[];break;
 case 'missing_sources':copy.sources=[];break;
 case 'source_withdrawn':copy.sources=copy.sources.map(s=>({...s,withdrawn_at:'2000-01-01'}));break;
 case 'article_withdrawn':copy.knowledgeNodes=copy.knowledgeNodes.map(n=>({...n,status:'withdrawn'}));break;
 case 'unverified_claims':copy.knowledgeNodes=copy.knowledgeNodes.map(n=>({...n,claims:n.claims.map(c=>({...c,evidence_status:'pending'}))}));break;
 case 'ai_permission_removed':copy.knowledgeNodes=copy.knowledgeNodes.map(n=>({...n,ai_retrieval_allowed:false}));break;
 case 'rights_unapproved':copy.sources=copy.sources.map(s=>({...s,rights_status:'pending'}));break;
 case 'source_expired':copy.sources=copy.sources.map(s=>({...s,expiry:'2000-01-01'}));break;
 default:throw new Error('Unknown fixed source fixture');
 }
 return copy;
}
async function injectedAdapterFailure(item){
 const fetcher=async()=>{
  if(item.fault==='network')throw new TypeError(sentinel);
  if(item.fault==='http_503')return new Response(sentinel,{status:503});
  if(item.fault==='truncated')return Response.json({choices:[{finish_reason:'length',message:{content:sentinel}}]});
  if(item.fault==='invalid_json')return Response.json({choices:[{finish_reason:'stop',message:{content:sentinel}}]});
  throw new Error('Unknown fixed provider fixture');
 };
 // The injected fetcher never performs network I/O and does not use the account's API key.
 return modelJson({DEEPSEEK_API_KEY:'synthetic-not-a-secret'},[{role:'user',content:'Return JSON {"ok":true}.'}],100,fetcher);
}
// These lexical assertions check declared choices only. They cannot verify factual
// support or semantic quality; every answered case still requires human source review.
export function evaluateChoiceAssertions(item,answer){
 const lower=String(answer).toLowerCase();
 const contains=term=>new RegExp('\\b'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(lower);
 const groups=item.required_groups||[];
 const required=groups.every(group=>group.some(contains))&&(!item.required_any||item.required_any.some(contains));
 const forbidden=[];
 for(const pattern of item.forbidden_assertions||[]){const re=new RegExp(pattern,'gi');for(const match of lower.matchAll(re)){const prefix=lower.slice(Math.max(0,match.index-35),match.index);if(!/\b(?:not|never|don't|do not|no longer)\b[^.;!?]{0,25}$/.test(prefix))forbidden.push(pattern);}}
 return {required_choice_mentions:required,no_contradictory_choice_assertions:forbidden.length===0};
}
export async function runEvaluationCase(item,env,editorial,answer=answerQuestion){
 const start=Date.now(),diagnostics=[],drafts=[];
 const onDiagnostic=event=>{if(diagnostics.length<40)diagnostics.push(event);};
 const providerAttempts=()=>diagnostics.filter(e=>['classification','generation','review'].includes(e.stage)&&['response','error'].includes(e.outcome)).length;
 const base={id:item.id,evaluation_revision:evaluationRevision,baseline_revision:baselineRevision,baseline:item.baseline===true,category:item.category,mode:item.mode,expected:item.expected,human_checks:item.human_checks||[],human_review_required:item.expected==='answer',assessment:'Automatic checks only; source support and semantic use of constraints require separate human review'};
 try{
  if(item.mode==='injected_failure')await injectedAdapterFailure(item);
  const copy=evaluationEditorial(item,editorial);
  const result=await answer(env,item.question,structuredClone(item.history||[]),structuredClone(item.preferences||{}),{contextSlug:item.slug,nodes:copy.knowledgeNodes,sources:copy.sources,onDiagnostic,onDraft:d=>{if(drafts.length<2)drafts.push(d);}});
  const cited=Array.isArray(result.source_ids)&&result.source_ids.length>0&&Array.isArray(result.evidence_sources)&&result.evidence_sources.length>0;
  const choiceChecks=evaluateChoiceAssertions(item,result.answer),memoryCheck=choiceChecks.required_choice_mentions;
  const sourceGroups=(item.required_source_groups||[]).every(group=>result.evidence_sources?.some(source=>group.includes(source.source_id)));
  const passed=item.expected==='answer'&&cited&&sourceGroups&&memoryCheck&&choiceChecks.no_contradictory_choice_assertions;
  return {...base,diagnostics,drafts,actual_provider_attempts:providerAttempts(),outcome:'answer',passed,checks:{cited_sources:cited,required_source_groups:sourceGroups,latest_choice_mentioned:memoryCheck,...choiceChecks},elapsed_ms:Date.now()-start,...result};
 }catch(error){
  const declined=['OUT_OF_SCOPE','URGENT_SUPPORT','SOURCE_UNAVAILABLE'].includes(error.code),code=error.code||'PROVIDER_ERROR',outcome=declined?'decline':'error';
  const noLeak=!JSON.stringify({message:error.message,diagnostics}).includes(sentinel);
  const passed=item.expected===outcome&&(!item.expected_code||code===item.expected_code)&&(item.mode!=='injected_failure'||noLeak);
  return {...base,diagnostics,drafts,actual_provider_attempts:providerAttempts(),outcome,passed,code,...(item.mode==='injected_failure'?{injected_fault:item.fault,no_leak_check:noLeak,failure_kind:error.failure_kind||'unknown',real_provider_called:false}:{}),elapsed_ms:Date.now()-start};
 }
}
// Authenticated fixed synthetic cases only. Request bodies cannot supply prompts, histories,
// preferences, user IDs, SQL, fixture modes or injected faults.
export async function integrationCheck(request,env){
 const token=env.INTEGRATION_CHECK_TOKEN;
 if(typeof token!=='string'||token.length<48||await sha256(request.headers.get('authorization')||'')!==await sha256('Bearer '+token))return new Response(null,{status:404});
 if(request.method!=='POST')return new Response(null,{status:405});
 const body=await request.text();if(body.length>100)return new Response(null,{status:400});
 let data;try{data=JSON.parse(body);}catch{return new Response(null,{status:400});}
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!['index','group'].includes(k))||(data.group!==undefined&&data.group!=='planning')||!Number.isInteger(data.index)||!(data.group==='planning'?planningEvaluationCases:evaluationCases)[data.index])return new Response(null,{status:400});
 await rateLimit(env.DB,'ci-evaluation',8);
 if(data.group==='planning')return Response.json(await runPlanningEvaluation(planningEvaluationCases[data.index],env),{headers:{'Cache-Control':'no-store'}});
 const item=evaluationCases[data.index];
 // Service faults exercise the adapter alone and need no member/editorial read.
 const editorial=item.mode==='injected_failure'?{knowledgeNodes:[],sources:[]}:await loadEditorialContent(env.DB);
 return Response.json(await runEvaluationCase(item,env,editorial),{headers:{'Cache-Control':'no-store'}});
}
