import test from 'node:test';
import assert from 'node:assert/strict';
import {wellnessDirections,wellnessCollections} from '../lib/wellness-directions.mjs';
import {routeMap} from '../lib/routes.mjs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {publicationIssues} from '../lib/content-gate.mjs';
import {wellnessActions} from '../lib/wellness.mjs';
test('wellness directions open distinct public collections with usable answers and actions',()=>{
 const paths=Object.values(wellnessDirections).map(d=>d.path);assert.equal(new Set(paths).size,4);
 for(const path of paths){assert.ok(routeMap.has(path));assert.ok(path.startsWith('/knowledge/chinese-wellness/'));assert.ok(!path.includes('?'));}
 for(const collection of Object.values(wellnessCollections)){
  assert.ok(collection.slugs.length>=3);
  for(const slug of collection.slugs){const node=knowledgeNodes.find(n=>n.slug===slug);assert.ok(node,slug);assert.deepEqual(publicationIssues(node,sources),[],slug);}
  for(const id of collection.actions){const action=wellnessActions.find(a=>a.id===id);assert.ok(action);assert.ok(collection.slugs.includes(action.slug));}
 }
});
