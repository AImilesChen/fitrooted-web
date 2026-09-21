import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {answerVisualSummaries,homepageKnowledgeCards,knowledgePaths} from '../lib/knowledge-visual-content.mjs';

test('homepage knowledge cards resolve to published claims and real sources',()=>{
 assert.deepEqual([...new Set(homepageKnowledgeCards.map(card=>card.type))].sort(),['action','compare','key_idea','myth','path','question','source']);
 for(const card of homepageKnowledgeCards){
  const source=sources.find(entry=>entry.id===card.source_id);
  const article=card.related_ids.map(slug=>knowledgeNodes.find(entry=>entry.slug===slug)).find(Boolean);
  const claim=article?.claims.find(entry=>entry.id===card.claim_id);
  assert.ok(source,`${card.id} source is missing`);
  assert.ok(article,`${card.id} related answer is missing`);
  assert.equal(claim?.source_id,card.source_id,`${card.id} claim does not match its source`);
  assert.equal(claim?.evidence_status,'verified');
  if(card.type==='source')assert.match(card.location,/Chapter 4: Active Adults, pp\. 56–63/);
  else assert.equal(card.location,claim.location);
  assert.equal(card.save_enabled,true);
 }
});

test('answer visual summaries cite only sources already checked on the answer',()=>{
 assert.ok(Object.keys(answerVisualSummaries).length>=10,'core answer template coverage regressed');
 for(const [slug,summary] of Object.entries(answerVisualSummaries)){
  const article=knowledgeNodes.find(entry=>entry.slug===slug);
  assert.ok(article,`${slug} is missing`);
  const claim=article.claims.find(entry=>entry.id===summary.source_claim_id);
  assert.ok(claim,`${slug} visual claim is missing`);
  assert.ok(summary.source_ids.includes(claim.source_id));
  assert.ok(summary.items.length>=2&&summary.items.length<=4);
  assert.ok(summary.fitrooted_explanation.includes('FitRooted'));
 }
});

test('nutrition and recovery hubs have complete source-backed card sets and saveable paths',()=>{
 for(const topic of ['nutrition','recovery'])assert.ok(homepageKnowledgeCards.filter(card=>card.topic===topic).length>=3,`${topic} card set is incomplete`);
 assert.deepEqual(knowledgePaths.map(path=>path.topic).sort(),['fat-loss','nutrition','recovery','strength-training']);
 for(const path of knowledgePaths){assert.equal(path.slugs.length,3);for(const slug of path.slugs)assert.equal(knowledgeNodes.find(item=>item.slug===slug)?.status,'published');}
});
