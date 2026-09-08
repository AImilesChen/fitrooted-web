import test from 'node:test';
import assert from 'node:assert/strict';
import {planningEvaluationCases,runPlanningEvaluation} from '../lib/planning-evaluation.mjs';
test('planning evaluation detects invented parsing values and preserves missing-data uncertainty',async()=>{
 const first=planningEvaluationCases[0];
 const good=await runPlanningEvaluation(first,{},async()=>({rows:first.expected_rows,unresolved:[]}));assert.equal(good.passed,true);
 const bad=await runPlanningEvaluation(first,{},async()=>({rows:[{...first.expected_rows[0],minutes:30}],unresolved:[]}));assert.equal(bad.passed,false);
 const missing=await runPlanningEvaluation(planningEvaluationCases[1],{},async()=>({rows:[],unresolved:['Date and duration are missing.']}));assert.equal(missing.passed,true);
 const review=await runPlanningEvaluation(planningEvaluationCases[2],{},async(e,k,p,f)=>({...f,reflection:'Missing entries remain unknown.',plan_proposal:null}));assert.equal(review.passed,true);
 const falseTotal=await runPlanningEvaluation(planningEvaluationCases[3],{},async(e,k,p,f)=>({...f,known:{minutes:100},reflection:'A reflection.',plan_proposal:null}));assert.equal(falseTotal.passed,false);
});
