import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {publicationIssues,publicSearch} from '../lib/content-gate.mjs';
import {routeMap} from '../lib/routes.mjs';

test('published answers have source evidence, concrete steps and reachable related records',()=>{
 assert.ok(knowledgeNodes.length>=6);
 for(const node of knowledgeNodes){
  assert.deepEqual(publicationIssues(node,sources),[]);
  assert.ok(node.quick.length>100&&node.steps.length>=3&&node.next.length>30);
  assert.match(node.reviewer,/no independent professional review/);
  assert.ok(routeMap.has('/answers/'+node.slug));
  for(const slug of node.related)assert.ok(knowledgeNodes.some(n=>n.slug===slug));
  for(const section of node.sections)for(const id of section.claims)assert.ok(node.claims.some(c=>c.id===id));
  for(const claim of node.claims){assert.ok(routeMap.has('/sources/'+claim.source_id));assert.equal(new URL(claim.url).protocol,'https:');if(claim.source_id==='hhs-2018')assert.match(claim.url,/#page=(56|58|60|61|62|63)$/);}
 }
});
test('ordinary beginner questions and common variants rank the intended answer first',()=>{
 for(const [query,slug] of [['I only have 2 days a week','two-days-a-week'],['twice a week','two-days-a-week'],['complete beginner','getting-started'],['equipment at home','home-equipment'],['restart after a break','restart-after-break'],['combine strength and cardio','strength-and-cardio']])assert.equal(publicSearch(knowledgeNodes,sources,query)[0]?.slug,slug,query);
 assert.deepEqual(publicSearch(knowledgeNodes,sources,'unfindablexyz'),[]);
 assert.equal(publicSearch(knowledgeNodes,sources,'').length,knowledgeNodes.length);
});
test('a withdrawn handbook removes its answers from retrieval and internal evidence is not serialized',()=>{
 const remaining=publicSearch(knowledgeNodes,sources.map(s=>s.id==='hhs-2018'?{...s,withdrawn_at:'2026-09-07'}:s),'');
 assert.equal(remaining.length,knowledgeNodes.filter(node=>node.claims.every(claim=>claim.source_id!=='hhs-2018')).length);
 assert.ok(remaining.every(r=>!knowledgeNodes.find(n=>n.slug===r.slug).claims.some(c=>c.source_id==='hhs-2018')));
 const result=publicSearch(knowledgeNodes,sources,'beginner')[0];
 assert.equal('claims' in result,false);assert.equal('reviewer' in result,false);
});
