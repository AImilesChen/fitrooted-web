import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import foodwayMap from '../lib/solar-term-foodway-map.json' with {type:'json'};
import visuals from '../lib/solar-term-visuals.json' with {type:'json'};
import {termEditorial} from '../lib/solar-term-editorial.mjs';
import {solarTerms,solarTermSources,termGuides} from '../lib/solar-terms.mjs';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');

test('each solar term has a distinct, scoped regional account and foodway',()=>{
 assert.equal(Object.keys(termEditorial).length,24);
 assert.deepEqual(Object.keys(termEditorial),solarTerms.map(term=>term.id));
 const contexts=new Set(),foodways=new Set(),sourceIds=new Set();
 for(const guide of termGuides){
  const editorial=termEditorial[guide.termId];
  const culture=guide.sections.find(section=>section.id==='culture');
  const food=guide.sections.find(section=>section.id==='foodway');
  assert.ok(culture&&food,guide.termId);
  assert.equal(culture.body,editorial.readerStory);
  assert.equal(food.body,editorial.foodway);
  assert.ok(culture.body.length>140&&food.body.length>110,guide.termId);
  assert.ok(editorial.context!==editorial.readerStory,guide.termId);
  assert.deepEqual(culture.sourceIds,[editorial.sourceId]);
  assert.deepEqual(food.sourceIds,[editorial.sourceId]);
  assert.ok(editorial.source.url.startsWith('https://'));
  assert.equal(editorial.source.url,foodwayMap.find(row=>row.termId===guide.termId).cultureSource);
  assert.ok(solarTermSources.some(source=>source.id===editorial.sourceId),guide.termId);
  contexts.add(culture.body);foodways.add(food.body);sourceIds.add(editorial.sourceId);
 }
 assert.equal(contexts.size,24);assert.equal(foodways.size,24);assert.equal(sourceIds.size,24);
});

test('all 24 book images and dish captions match the published product manifest',()=>{
 assert.equal(visuals.length,24);
 assert.deepEqual(visuals.map(item=>item.termId),solarTerms.map(term=>term.id));
 for(const [index,visual] of visuals.entries()){
  const row=foodwayMap[index];
  assert.equal(visual.dishTitle,row.bookDishCandidate);
  assert.equal(visual.recipeMatch,'visually checked');
  assert.ok(visual.sceneCaption&&visual.visualIngredients&&visual.credit.includes('AI'));
  for(const [path,hash] of [[visual.scene,visual.sceneSha256],[visual.dish,visual.dishSha256]]){
   assert.match(path,/^\/images\/solar-terms-book\/\d\d-(scene|dish)\.jpg$/);
   const bytes=readFileSync(join(root,'public',path.slice(1)));
   assert.ok(bytes.length>20000&&bytes.length<1000000,`${row.termId}: unexpected asset size`);
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,`${row.termId}: image changed without a manifest review`);
  }
 }
 assert.equal(new Set(visuals.map(item=>item.sceneSha256)).size,24);
 assert.equal(new Set(visuals.map(item=>item.dishSha256)).size,24);
 assert.equal(foodwayMap.filter(row=>row.siteRecipeId).length,11);
 assert.equal(foodwayMap.filter(row=>!row.siteRecipeId).length,13);
});
