import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {homepageKnowledgeCards} from '../lib/knowledge-visual-content.mjs';
import {buildSourceRecord,buildSourceRecords,buildTopicHub,topicSlugs} from '../lib/knowledge-discovery.mjs';

test('every topic hub has a published start, a real path and source-linked answers',()=>{
 for(const slug of topicSlugs()){
  const hub=buildTopicHub(slug,knowledgeNodes,sources,homepageKnowledgeCards);
  assert.ok(hub,`${slug} hub is missing`);
  assert.equal(hub.start?.status,'published',`${slug} start answer is not published`);
  assert.ok(hub.path.length>=3,`${slug} path is incomplete`);
  assert.ok(hub.answers.length>=4,`${slug} needs enough published answers for a hub`);
  for(const source of hub.sources){
   assert.ok(source.answerCount>0);
   assert.ok(source.claimCount>0);
   assert.ok(hub.answers.some(answer=>answer.claims.some(claim=>claim.source_id===source.id)));
  }
 }
});

test('topic cards never cross into an unrelated answer or missing source',()=>{
 for(const slug of topicSlugs()){
  const hub=buildTopicHub(slug,knowledgeNodes,sources,homepageKnowledgeCards);
  for(const card of hub.cards){
   const normalized=card.topic==='training'?'strength-training':card.topic;
   assert.equal(normalized,slug);
   assert.ok(card.related_ids.some(id=>hub.answers.some(answer=>answer.slug===id)));
   assert.ok(sources.some(source=>source.id===card.source_id));
  }
 }
});

test('source index derives topics, claims and answer counts from published records',()=>{
 const records=buildSourceRecords(knowledgeNodes,sources,homepageKnowledgeCards);
 assert.equal(records.length,sources.filter(source=>source.rights_status==='approved').length);
 for(const source of records){
  for(const claim of source.claims){
   const answer=source.answers.find(item=>item.slug===claim.answerSlug);
   assert.ok(answer,`${source.id} claim answer is missing`);
   assert.ok(answer.claims.some(item=>item.id===claim.id&&item.source_id===source.id));
   assert.ok(source.topics.includes(answer.topic));
  }
 }
 const hhs=buildSourceRecord('hhs-2018',knowledgeNodes,sources,homepageKnowledgeCards);
 assert.ok(hhs.answers.length>0);
 assert.ok(hhs.claims.every(claim=>claim.location&&claim.support_note));
 assert.ok(hhs.cards.every(card=>card.source_id==='hhs-2018'));
 assert.equal(buildSourceRecord('not-a-real-source',knowledgeNodes,sources,homepageKnowledgeCards),null);
});
