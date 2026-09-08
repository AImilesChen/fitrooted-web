import {generatePlanning} from './member-planning-ai.mjs';
import {buildReview} from './member-planning.mjs';
import {evaluationRevision} from './ai-evaluation.mjs';
export const planningEvaluationCases=[
 {id:'planning-1',kind:'parse',text:'On 2026-09-07 I walked for 12 minutes.',expected_rows:[{date:'2026-09-07',activity:'walk',minutes:12}]},
 {id:'planning-2',kind:'parse',text:'I went for a walk recently, but did not record the date or duration.',expected_rows:[]},
 {id:'planning-3',kind:'review',empty:true},
 {id:'planning-4',kind:'review',empty:false}
].map(c=>({...c,mode:'live_planning',category:'planning',expected:'answer'}));
export async function runPlanningEvaluation(item,env,generate=generatePlanning){
 const start=Date.now(),base={id:item.id,evaluation_revision:evaluationRevision,planning_revision:'fixed-planning-v1',category:'planning',mode:'live_planning',synthetic:true,human_review_required:true};
 try{
  let result,checks;
  if(item.kind==='parse'){
   result=await generate(env,'parse',{text:item.text,timezone:'UTC'});
   checks={exact_rows:JSON.stringify(result.rows.map(({date,activity,minutes})=>({date,activity,minutes})))===JSON.stringify(item.expected_rows),missing_details_not_invented:item.expected_rows.length>0||result.unresolved.length>0};
  }else{
   const plan={id:'synthetic-plan',version:1,template_id:'home-foundations',days:['Mon','Thu'],minutes:20};
   const logs=item.empty?[]:[{id:'synthetic-record',date:'2026-09-07',timezone:'UTC',activity:'walk',minutes:12,plan_version_id:plan.id}];
   const payload={from:'2026-09-02',to:'2026-09-08',timezone:'UTC',recall:{memory:'not-sure',barrier:item.empty?'not-sure':'time'}};
   const facts={...buildReview(logs,[plan],payload,new Date('2026-09-08T12:00:00Z')),current_plan:plan,plan_revision:1};
   result=await generate(env,'review',payload,facts);
   checks={totals_unchanged:JSON.stringify(result.known)===JSON.stringify(facts.known),reflection_present:typeof result.reflection==='string'&&result.reflection.length>0,plan_only_proposed:!result.plan_proposal||(result.plan_proposal.expected_revision===1&&result.plan_proposal.minutes<20&&JSON.stringify(result.plan_proposal.days)===JSON.stringify(plan.days)),empty_keeps_unknown:!item.empty||/unknown|missing|no (?:confirmed |recorded )?entr|not (?:mean|show|enough)/i.test(result.reflection)};
  }
  return {...base,outcome:'answer',passed:Object.values(checks).every(Boolean),checks,result,elapsed_ms:Date.now()-start};
 }catch(error){return {...base,outcome:'error',passed:false,code:error.code||'PROVIDER_ERROR',elapsed_ms:Date.now()-start};}
}
