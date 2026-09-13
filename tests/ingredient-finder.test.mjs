import test from 'node:test';
import assert from 'node:assert/strict';
import {parseIngredients,findByIngredients,findByName,ingredientQuestion} from '../lib/ingredient-finder.mjs';
import {catalogRecipes} from '../lib/wellness-meals.mjs';
import {recipeContext} from '../lib/recipe-context.mjs';
test('ingredient recognition handles English and Chinese without substring false positives',()=>{
 assert.deepEqual(new Set(parseIngredients('我有鸡蛋、番茄、豆腐').keys),new Set(['egg','tomato','tofu']));
 assert.deepEqual(new Set(parseIngredients('eggs, tomatoes, soy sauce').keys),new Set(['egg','tomato','soy-sauce']));
 assert.deepEqual(parseIngredients('sugar, milkshake, unicorn').keys,['sugar']);
 assert.ok(parseIngredients('鸡蛋、火龙果').unknown.includes('火龙果'));
});
test('matches never assume pantry supplies and respect exclusions and dish categories',()=>{
 const keys=['cucumber'];const a=findByIngredients(catalogRecipes,keys);const salad=a.find(x=>x.recipe.id==='cucumber-vinegar-salad');assert.deepEqual(new Set(salad.missing),new Set(['garlic','vinegar','soy-sauce']));
 const b=findByIngredients(catalogRecipes,keys,{pantry:['garlic','vinegar','soy-sauce']});assert.equal(b[0].recipe.id,'cucumber-vinegar-salad');assert.deepEqual(b[0].missing,[]);
 assert.equal(findByIngredients(catalogRecipes,['cucumber'],{avoid:['cucumber']}).length,0);
 assert.ok(findByIngredients(catalogRecipes,[],{category:'Desserts & snacks'}).every(x=>x.recipe.kind==='dessert'));
 assert.ok(findByIngredients(catalogRecipes,[],{protein:'fish'}).every(x=>x.recipe.protein==='fish'));
});
test('AI cooking context comes from catalogue, remains scoped and retains known recipes on follow-up',()=>{
 const results=findByIngredients(catalogRecipes,['cucumber']);const q=ingredientQuestion(['cucumber'],results,'Can I prepare this first?');assert.ok(q.length<=1200);
 const context=recipeContext(q,[],'wellness-meal-prep');assert.ok(context.some(r=>r.id==='cucumber-vinegar-salad'));assert.ok(context.every(r=>r.steps.length>=3));
 assert.equal(recipeContext(q,[],'other').length,0);assert.equal(recipeContext('invented-recipe',[],'wellness-meal-prep').length,0);
 assert.ok(recipeContext('How many portions?',[{question:q}],'wellness-meal-prep').length>0);
});

test('dish-name search covers the catalogue without broadening a title into ingredient matches',()=>{
 const options={cuisine:'all',maxTime:10000};
 assert.equal(findByName(catalogRecipes,'',options).length,catalogRecipes.length);
 assert.ok(findByName(catalogRecipes,'蒸鸡',options).some(x=>x.recipe.id==='mushroom-steamed-chicken'));
 assert.ok(findByName(catalogRecipes,'STEAMED CHICKEN',options).some(x=>x.recipe.id==='mushroom-steamed-chicken'));
 assert.equal(findByName(catalogRecipes,'unknown dish xyz',options).length,0);
 assert.ok(findByName(catalogRecipes,'soup',options).every(x=>x.recipe.title.toLowerCase().includes('soup')||x.recipe.id.includes('soup')));
 assert.equal(findByName(catalogRecipes,'steamed chicken',{...options,avoid:['chicken']}).length,0);
});
