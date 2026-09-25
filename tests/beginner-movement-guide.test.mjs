import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {knowledgeNodes} from '../lib/editorial-content.mjs';

test('beginner plan links resolve to actionable illustrated movement guidance',()=>{
 const answer=knowledgeNodes.find(item=>item.slug==='getting-started');
 assert.ok(answer);
 assert.ok(answer.sections.some(section=>section.id==='try-a-movement'));
 assert.ok(answer.sections.some(section=>section.id==='whole-body'));
 const component=readFileSync(new URL('../components/knowledge.jsx',import.meta.url),'utf8');
 for(const asset of ['sit-to-stand-guide.webp','wall-press-up-guide.webp']){
  assert.match(component,new RegExp('/images/knowledge/'+asset.replace('.','\\.')));
  assert.ok(statSync(new URL('../public/images/knowledge/'+asset,import.meta.url)).size>10_000);
 }
 assert.match(component,/Original FitRooted visual guide/i);
 assert.match(component,/complete NHS illustrated instructions/i);
 assert.match(component,/pain, dizziness or unsteadiness/i);
});
