import test from 'node:test';
import assert from 'node:assert/strict';
import {auditRemoteKnowledge,auditStaticKnowledge} from '../scripts/check-knowledge-release.mjs';

test('release audit keeps all revised answers publishable with unchanged tiers',()=>{
 const result=auditStaticKnowledge();
 assert.deepEqual(result.problems,[]);
 assert.equal(result.articles,31);
 assert.deepEqual(result.tiers,{public:9,preview:17,member:5});
 assert.deepEqual(result.launchStandard,{complete_answer:31,today_action:31,difficulty_adjustment:31});
});

test('release audit catches D1 content, source, withdrawal and policy masking',()=>{
 const problems=auditRemoteKnowledge({
  articleHeads:[{slug:'food-labels',published_version_id:'old-version',withdrawn:0},{slug:'walking-start',withdrawn:1}],
  sourceHeads:[{source_id:'nhs-labels',published_version_id:'old-source'}],
  sourceControls:[{source_id:'fogg-anchor',withdrawn:1}],
  accessPolicies:[{article_slug:'food-labels',access_tier:'member',trial_available:0}]
 });
 assert.equal(problems.length,5);
 assert.ok(problems.some(problem=>problem.includes('published D1 version')));
 assert.ok(problems.some(problem=>problem.includes('D1 access policy differs')));
});
