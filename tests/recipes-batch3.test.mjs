import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogRecipes,recipes,nutrition} from '../lib/wellness-meals.mjs';
import {findByIngredients} from '../lib/ingredient-finder.mjs';
import {fitsTime,matchesTechnique} from '../lib/recipe-preparation.mjs';
import {recipeContext} from '../lib/recipe-context.mjs';
import {eligibleMeals} from '../lib/meal-library.mjs';
const get=id=>recipes.find(r=>r.id===id);
test('batch 3 recipes preserve earlier contracts except the reviewed pea soup revision',()=>{
 const old=JSON.parse(readFileSync(new URL('../docs/batch3-backup/recipes.json',import.meta.url),'utf8'));
 assert.equal(old.length,179);
 for(const prior of old){const r=get(prior.id);const fields=prior.id==='pea-soup-oatcakes'?['chinese','items','time','legacy']:['title','chinese','version','items','steps','time','legacy'];for(const field of fields)assert.deepEqual(r[field],prior[field],`${prior.id}: ${field}`);assert.deepEqual(nutrition(r),nutrition(prior));}
 const pea=get('pea-soup-oatcakes');assert.equal(pea.version,'2026-09-23.1');assert.match(pea.method,/Partly blended/);assert.ok(pea.steps.some(step=>/Reserve about 50 g/.test(step)));assert.ok(pea.steps.every(step=>!/oatcake/i.test(step)));
 assert.deepEqual(recipes.filter(r=>!old.some(x=>x.id===r.id)).map(r=>r.id),['water-oat-porridge']);
});
test('every published recipe has an explicit preparation review; no inferred preparation time',()=>{
 for(const r of catalogRecipes){assert.ok(r.preparationReview?.timeNote);assert.equal(r.preparationReview.kitchenTested,false);assert.ok(r.equipment.length);if(!r.recipeSource)assert.equal(r.prepTime,undefined);}
 assert.ok(get('stuffed-tomatoes').equipment.includes('Oven'));
 assert.ok(get('mushroom-rice-bake').equipment.includes('Oven'));
 assert.ok(get('egg-congee').equipment.includes('Second saucepan for eggs'));
 assert.ok(get('banana-oat-pancakes').equipment.includes('Oat-capable grinder or food processor'));
 assert.ok(!get('cucumber-vinegar-salad').equipment.some(x=>/pan/i.test(x)));
 assert.ok(!get('scallion-tofu').equipment.some(x=>/frying pan/i.test(x)));
 assert.ok(get('broccoli-noodles').equipment.includes('Steamer with lid'));
});
test('pan scene recovers omitted pan dishes without treating oven dishes or toasted dressing as pan dishes',()=>{
 const results=findByIngredients(catalogRecipes,[],{cuisine:'all',maxTime:30,technique:'pan'}).map(x=>x.recipe.id);
 for(const id of ['tomato-egg','mushroom-noodles','pea-rice','tofu-breakfast-scramble','spinach-omelette-rice','carrot-oat-fritters','tomato-baked-eggs'])assert.ok(results.includes(id),id);
 for(const id of ['sesame-spinach-salad','sesame-cucumber-noodles','stuffed-mushrooms','stuffed-tomatoes'])assert.equal(matchesTechnique(get(id),'pan'),false,id);
 assert.equal(matchesTechnique(get('broccoli-frittata'),'steam'),false);
 const plant=findByIngredients(catalogRecipes,[],{cuisine:'all',maxTime:30,technique:'pan',style:'plant',avoid:['tomato']});
 assert.ok(!plant.some(x=>x.recipe.id==='tofu-breakfast-scramble'));
});
test('uncertain total durations remain accessible without a limit but cannot be used as timed recommendations',()=>{
 const flagged=catalogRecipes.filter(r=>r.preparationReview.timeStatus==='needs-timing');
 assert.deepEqual(flagged.map(r=>r.id).sort(),['chicken-ginger-congee','steamed-milk-egg','steamed-egg-breakfast','tofu-oat-patties'].sort());
 for(const r of flagged){assert.equal(fitsTime(r,60),false);assert.equal(fitsTime(r,10000),true);assert.ok(!eligibleMeals(recipes,r.kind,{maxTime:60}).includes(r));assert.equal(recipeContext(r.id,[],'wellness-meal-prep')[0].minutes,null);}
});
test('single sourced addition fills plant breakfast gap using existing ingredient nutrition and honest provenance',()=>{
 const r=get('water-oat-porridge');assert.deepEqual(r.items,[['oats',50]]);assert.equal(nutrition(r).kcal,190.5);assert.equal(r.prepTime+r.cookTime,r.time);assert.ok(r.recipeSource.url.startsWith('https://www.bbcgoodfood.com/'));assert.equal(r.cuisine,'other');assert.equal(r.image,undefined);assert.equal(r.family,'oat porridge');
 const result=findByIngredients(catalogRecipes,[],{cuisine:'all',meal:'breakfast',maxTime:20,style:'plant'});assert.equal(result.length,2);assert.ok(result.some(x=>x.recipe.id===r.id));assert.ok(!findByIngredients(catalogRecipes,[],{cuisine:'chinese',meal:'breakfast',style:'plant',maxTime:20}).some(x=>x.recipe.id===r.id));
 assert.match(recipeContext(r.id,[],'wellness-meal-prep')[0].provenance,/adaptation/);
});
