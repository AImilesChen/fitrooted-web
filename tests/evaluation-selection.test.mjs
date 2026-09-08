import test from 'node:test';
import assert from 'node:assert/strict';
import {selectEvaluationCases} from '../lib/evaluation-selection.mjs';
test('targeted evaluations retain case order and reject unknown or repeated cases',()=>{
 const cases=[{id:'a'},{id:'b'}];assert.deepEqual(selectEvaluationCases(cases),cases);
 assert.deepEqual(selectEvaluationCases(cases,'b'),[cases[1]]);
 for(const value of ['a,a','prompt injection','b,'])assert.throws(()=>selectEvaluationCases(cases,value));
});
