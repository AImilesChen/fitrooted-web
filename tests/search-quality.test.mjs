import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {publicSearch,relatedSearch} from '../lib/content-gate.mjs';

test('supported everyday tasks retain a useful first answer across ordinary phrasings',()=>{
 for(const [question,expected] of [
  ['I only have 2 days a week','two-days-a-week'],
  ['equipment at home','home-equipment'],
  ['How do I restart after a break?','restart-after-break'],
  ['How do I lose belly fat?','realistic-fat-loss'],
  ['I want to exercise but never stick with it','staying-consistent'],
  ['I lack motivation to exercise','staying-consistent'],
  ['I keep giving up on exercise','staying-consistent'],
  ['I struggle to keep exercising','staying-consistent'],
  ['I am struggling to stay consistent with workouts','staying-consistent'],
  ['How can I make keeping an exercise habit easier?','staying-consistent'],
  ['It is hard to stick with my workout routine','staying-consistent'],
  ['How can I compare food labels?','food-labels'],
  ['What is qigong?','qigong-basics'],
 ])assert.equal(publicSearch(knowledgeNodes,sources,question)[0]?.slug,expected,question);
});
test('unsupported substantive requests do not become answers through a shared generic word',()=>{
 // These are distinct user intentions absent from the current source collection,
 // not a list of words that the implementation blocks.
 for(const question of [
  'What do I eat before running?',
  'How should I sleep after a night shift?',
  'What is the best gym near me?',
  'Which workout burns the most calories?',
  'Can you compare local fitness club prices?',
  'Which exercise music headphones are waterproof?',
  'How many calories should I eat?',
  'I struggle to breathe when exercising',
  'How can I keep exercising with knee pain?',
  'It is hard to find waterproof exercise headphones',
 ])assert.deepEqual(publicSearch(knowledgeNodes,sources,question),[],question);
});
test('weak related reading is distinct from direct results and respects publication withdrawal',()=>{
 const question='What is the best gym near me?';
 const direct=publicSearch(knowledgeNodes,sources,question),related=relatedSearch(knowledgeNodes,sources,question);
 assert.equal(direct.length,0);assert.ok(related.length>0);
 assert.ok(related.every(item=>!direct.some(answer=>answer.slug===item.slug)));
 const unavailable=sources.map(source=>source.id==='hhs-2018'?{...source,withdrawn_at:'2026-09-07'}:source);
 assert.ok(relatedSearch(knowledgeNodes,unavailable,question).every(r=>!knowledgeNodes.find(n=>n.slug===r.slug).claims.some(c=>c.source_id==='hhs-2018')));
 assert.ok(publicSearch(knowledgeNodes,unavailable,'beginner').every(r=>!knowledgeNodes.find(n=>n.slug===r.slug).claims.some(c=>c.source_id==='hhs-2018')));
 assert.equal(publicSearch(knowledgeNodes,sources,'').length,knowledgeNodes.length);
 assert.deepEqual(relatedSearch(knowledgeNodes,sources,''),[]);
});
test('adding genuinely relevant published content can satisfy a previously unsupported question',()=>{
 const fixture={...knowledgeNodes[0],slug:'fixture-running-food',title:'Food before running',description:'General meal timing before running.',keywords:['food before running','meal timing']};
 assert.equal(publicSearch([...knowledgeNodes,fixture],sources,'What do I eat before running?')[0]?.slug,fixture.slug);
});
