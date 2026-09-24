import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {buildSourceRecord} from '../lib/knowledge-discovery.mjs';
import {claimPresentationLabel,groupArticleSources,groupSourceUses} from '../lib/knowledge-source-view.mjs';

test('source presentation groups repeated claims without losing passages or article links',()=>{
 const answer=knowledgeNodes.find(item=>item.slug==='strength-and-cardio');
 const groups=groupArticleSources(answer,sources);
 assert.equal(groups.length,new Set(answer.claims.map(claim=>claim.source_id)).size);
 assert.deepEqual(groups.flatMap(group=>group.claims.map(claim=>claim.id)),answer.claims.map(claim=>claim.id));
 assert.equal(groups[0].source.id,answer.claims[0].source_id);
 const record=buildSourceRecord('hhs-2018',knowledgeNodes,sources,[]);
 const uses=groupSourceUses(record);
 assert.deepEqual(uses.flatMap(use=>use.claims.map(claim=>claim.id)),record.claims.map(claim=>claim.id));
 assert.ok(uses.every(use=>knowledgeNodes.some(article=>article.slug===use.slug)));
 assert.equal(claimPresentationLabel({claim_type:'inference'}),'FitRooted application');
 assert.equal(claimPresentationLabel({claim_type:'modern_evidence'}),'Supported by the source');
});
