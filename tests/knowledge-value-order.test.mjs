import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes} from '../lib/editorial-content.mjs';
import {knowledgeValueBatches,knowledgeValueRank,sortKnowledgeByValue} from '../lib/knowledge-value-order.mjs';

test('five user-value groups cover every answer exactly once',()=>{
 assert.equal(knowledgeValueBatches.length,5);
 const grouped=knowledgeValueBatches.flatMap(group=>group.slugs);
 assert.equal(grouped.length,31);
 assert.equal(new Set(grouped).size,grouped.length);
 assert.deepEqual(new Set(grouped),new Set(knowledgeNodes.map(item=>item.slug)));
 assert.deepEqual(knowledgeValueBatches.map(group=>group.id),['beginner-time','consistency-restart','training-structure','food-decisions','chinese-wellness']);
});

test('value ordering is stable without mutating the supplied results',()=>{
 const input=[knowledgeNodes.find(item=>item.slug==='wellness-baduanjin'),knowledgeNodes.find(item=>item.slug==='busy-week'),knowledgeNodes.find(item=>item.slug==='getting-started')];
 const original=[...input];
 const sorted=sortKnowledgeByValue(input);
 assert.deepEqual(input,original);
 assert.deepEqual(sorted.map(item=>item.slug),['getting-started','busy-week','wellness-baduanjin']);
 assert.ok(knowledgeValueRank('short-workouts')<knowledgeValueRank('staying-consistent'));
 assert.equal(knowledgeValueRank('unknown'),Number.MAX_SAFE_INTEGER);
});
