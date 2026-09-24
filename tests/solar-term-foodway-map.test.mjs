import test from 'node:test';
import assert from 'node:assert/strict';
import foodwayMap from '../lib/solar-term-foodway-map.json' with {type:'json'};
import {solarTerms,linksForTerm} from '../lib/solar-terms.mjs';
import {recipes} from '../lib/wellness-meals.mjs';

test('the free recipe and book candidate share one 24-term editorial record',()=>{
 assert.equal(foodwayMap.length,24);
 assert.deepEqual(foodwayMap.map(row=>row.termId),solarTerms.map(term=>term.id));
 const recipeIds=new Set(recipes.map(recipe=>recipe.id));
 for(const row of foodwayMap){
  assert.ok(['regional_tradition','seasonal_ingredient','modern_dish'].includes(row.foodwayType),row.termId);
  assert.ok(row.region&&row.cultureCue&&row.bookDishCandidate,row.termId);
  assert.match(row.cultureSource,/^https:\/\//,row.termId);
  assert.equal(row.bookState,'published_v10',row.termId);
  assert.equal(row.pdfChapter,solarTerms.findIndex(term=>term.id===row.termId)+1,row.termId);
  if(row.siteRecipeId){
   assert.ok(recipeIds.has(row.siteRecipeId),row.termId);
   assert.equal(row.onlineRelation,'related_variant',row.termId);
   const [link]=linksForTerm(row.termId,(type,id)=>type==='recipe'&&id===row.siteRecipeId);
   assert.equal(link?.relationship,'related_variant',row.termId);
  }else{
   assert.equal(row.onlineRelation,'no_matching_online_recipe',row.termId);
   assert.deepEqual(linksForTerm(row.termId),[],row.termId);
  }
 }
 assert.equal(foodwayMap.filter(row=>row.bookState==='published_v10').length,24);
 assert.equal(foodwayMap.find(row=>row.termId==='qingming').siteRecipeId,null);
 assert.equal(foodwayMap.find(row=>row.termId==='lixia').siteRecipeId,null);
});
