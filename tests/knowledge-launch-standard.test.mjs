import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes} from '../lib/editorial-content.mjs';
import {enhancedArticleGuides} from '../lib/enhanced-article-guides.mjs';
import {assessKnowledgeLaunchStandard,knowledgeLaunchQuestions} from '../lib/knowledge-launch-standard.mjs';

test('all 31 answers pass the three non-negotiable launch questions',()=>{
 assert.equal(knowledgeLaunchQuestions.length,3);
 assert.equal(knowledgeNodes.length,31);
 for(const article of knowledgeNodes){
  const assessment=assessKnowledgeLaunchStandard(article,enhancedArticleGuides[article.slug]);
  assert.deepEqual(assessment.issues,[],`${article.slug}: ${assessment.issues.join(', ')}`);
  assert.deepEqual(assessment.results,{complete_answer:true,today_action:true,difficulty_adjustment:true},article.slug);
 }
});

test('a single failed question keeps an answer below the launch standard',()=>{
 const article=knowledgeNodes[0],guide=enhancedArticleGuides[article.slug];
 const cases=[
  [{...article,quick:'Read the NHS website for the answer.'},'LAUNCH_STANDARD_COMPLETE_ANSWER'],
  [article,'LAUNCH_STANDARD_TODAY_ACTION',{...guide,today:{title:'Today',steps:['Only one vague step']}}],
  [article,'LAUNCH_STANDARD_DIFFICULTY_ADJUSTMENT',{...guide,adjustments:[]}],
 ];
 for(const [changedArticle,expected,changedGuide=guide] of cases){
  const assessment=assessKnowledgeLaunchStandard(changedArticle,changedGuide);
  assert.ok(assessment.issues.includes(expected),expected);
 }
});
