import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {expandedAnswers} from '../lib/expanded-answers.mjs';
import {buildKnowledgeRegister,contentCoverage,knowledgeRegister} from '../lib/knowledge-register.mjs';
import {publicationIssues} from '../lib/content-gate.mjs';
import {routeMap} from '../lib/routes.mjs';

test('full content baseline keeps twenty core answers plus three auxiliary wellness answers',()=>{
 assert.equal(contentCoverage.core_answers,25);
 assert.equal(contentCoverage.wellness_answers,6);
 assert.equal(contentCoverage.public_answers,31);
 assert.ok(contentCoverage.evidence_records>=40);
 assert.equal(contentCoverage.independent_professionally_reviewed,0);
 assert.equal(new Set(knowledgeNodes.map(node=>node.slug)).size,knowledgeNodes.length);
 for(const article of expandedAnswers){
  assert.deepEqual(publicationIssues(article,sources),[],article.slug);
  assert.ok(routeMap.has('/answers/'+article.slug));
  assert.ok(article.steps.length>=3&&article.quick.length>100&&article.next.length>30);
  assert.match(article.example,/FitRooted example/);
  for(const section of article.sections)assert.ok(section.claims.length>0);
 }
});
test('knowledge records retain concrete text and exact evidence, with no fabricated human approval',()=>{
 assert.equal(new Set(knowledgeRegister.map(node=>node.id)).size,knowledgeRegister.length);
 for(const record of knowledgeRegister.filter(node=>node.public_eligible)){
  assert.ok(record.text.length>50&&record.claims.length>0);
  assert.equal(record.independent_professional_review,false);
  assert.equal(record.review_status,'source_compared_by_ai');
  assert.equal(record.ai_eligible,true);
  for(const claim of record.claims){assert.ok(claim.support_note&&claim.location);assert.equal(new URL(claim.url).protocol,'https:');}
 }
});
test('withdrawing a source removes affected knowledge records from public and AI eligibility',()=>{
 const withdrawn=buildKnowledgeRegister(knowledgeNodes,sources.map(source=>source.id==='nccih-qigong'?{...source,withdrawn_at:'2026-09-07'}:source));
 const affected=withdrawn.filter(record=>record.article_slug==='qigong-basics');
 assert.ok(affected.length>0);
 for(const record of affected){assert.equal(record.public_eligible,false);assert.equal(record.ai_eligible,false);assert.equal(record.review_status,'unavailable');}
 assert.ok(withdrawn.find(record=>record.article_slug==='getting-started').public_eligible);
});
