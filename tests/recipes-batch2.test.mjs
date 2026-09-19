import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recipes,catalogRecipes} from '../lib/wellness-meals.mjs';
import {breakfastTypes,typesFor} from '../lib/recipe-taxonomy.mjs';
import {findByName,findByIngredients,parseIngredients} from '../lib/ingredient-finder.mjs';
import {initialFilters,restoreLibraryState,clearedFilters} from '../lib/recipe-library-state.mjs';
import {emptyDishWeek,appendDish,appendToWeek,shoppingTotals,reconcileShopping} from '../lib/dish-plan.mjs';
const options={cuisine:'all',maxTime:10000};
test('all 19 breakfast identities have reviewed types, with no lost or duplicate catalogue records',()=>{
 const breakfast=catalogRecipes.filter(r=>r.kind==='breakfast');
 assert.deepEqual(Object.keys(breakfastTypes).sort(),breakfast.filter(r=>Object.hasOwn(breakfastTypes,r.id)).map(r=>r.id).sort());
 const result=findByIngredients(catalogRecipes,[],{...options,meal:'breakfast'});
 assert.equal(result.length,breakfast.length);assert.equal(new Set(result.map(x=>x.recipe.id)).size,breakfast.length);
 assert.ok(breakfast.every(r=>typesFor(r).length&&!typesFor(r).includes('Breakfast')));
 assert.equal(findByIngredients(catalogRecipes,[],{...options,meal:'breakfast',category:'Soups'}).length,4);
 const baseline=JSON.parse(readFileSync(new URL('../docs/batch2-backup/recipe-identities.json',import.meta.url),'utf8'));
 assert.deepEqual(recipes.filter(r=>baseline.some(old=>old.id===r.id)).map(r=>({id:r.id,legacy:Boolean(r.legacy),items:r.items,time:r.time})),baseline);
});
test('normalised aliases, AND filters, compound exclusions and missing-first order',()=>{
 assert.deepEqual(parseIngredients('米饭, cooked rice').keys,[]);assert.equal(parseIngredients('米饭').unknown.length,1);
 assert.equal(findByName(catalogRecipes,'  冬菇蒸鸡  ',options)[0].recipe.id,'mushroom-steamed-chicken');
 assert.ok(findByName(catalogRecipes,'ＳＴＥＡＭＥＤ   ＣＨＩＣＫＥＮ',options).length);
 assert.equal(findByName(catalogRecipes,'冬菇蒸鸡',{...options,avoid:['chicken']}).length,0);
 assert.ok(findByIngredients(catalogRecipes,[],{...options,avoid:['egg']}).every(x=>!x.recipe.items.some(([k])=>['egg','noodles'].includes(k))));
 const matches=findByIngredients(catalogRecipes,['egg','tofu'],options);
 assert.ok(matches.every((x,i)=>!i||x.missing.length>=matches[i-1].missing.length));
 assert.deepEqual(clearedFilters({...initialFilters,time:20,avoid:['egg']}),{...initialFilters,avoid:['egg']});
});
test('append keeps other meals intact; duplicates and invalid portions never mutate original',()=>{
 const original=emptyDishWeek();original[1][2]=[{id:'egg-congee',servings:2}];
 const next=appendDish(original,1,2,{id:'tofu-rice',servings:1},recipes);
 assert.equal(next[1][2].length,2);assert.equal(original[1][2].length,1);
 assert.throws(()=>appendDish(next,1,2,{id:'tofu-rice',servings:1},recipes),/already/);
 assert.throws(()=>appendDish(next,0,0,{id:'tofu-rice',servings:5},recipes));
 assert.throws(()=>appendDish(next,7,0,{id:'tofu-rice',servings:1},recipes));
});
test('shopping ticks survive unrelated changes but cannot return after a quantity changes and reverts',()=>{
 const marks={egg:{state:'bought',grams:100},rice:{state:'have',grams:60}};
 const before=[{key:'egg',grams:100},{key:'rice',grams:60}];
 const after=[{key:'egg',grams:100},{key:'rice',grams:60.1},{key:'oil',grams:3}];
 const kept=reconcileShopping(marks,before,after);
 assert.deepEqual(kept,{egg:marks.egg});assert.deepEqual(reconcileShopping(kept,after,before),kept);
 const week=emptyDishWeek();week[0][0]=[{id:'fractional',servings:1}];
 assert.equal(shoppingTotals(week,()=>({title:'Fractional test',items:[['oil',3.14]]}))[0].grams,3.14);
 assert.deepEqual(reconcileShopping(marks,before,[]),{});
});
test('session recovery rejects malformed, expired or unknown filters and preserves loaded page',()=>{
 const now=Date.now(),valid={version:2,expires:now+3600000,filters:{...initialFilters,avoid:['egg']},confirmed:['tofu'],pantry:[],mode:'name',input:'soup',submitted:'soup',page:3,scroll:2345};
 assert.equal(restoreLibraryState(JSON.stringify(valid),now).page,3);
 for(const bad of [{...valid,expires:null},{...valid,expires:now-1},{...valid,filters:{...initialFilters,time:'invalid'}},{...valid,confirmed:['invented']},{...valid,scroll:'bad'}])assert.equal(restoreLibraryState(JSON.stringify(bad),now),null);
 assert.equal(restoreLibraryState('{bad'),null);
});

test('saved target is read and appended without replacing other dishes or snapshots',()=>{
 const snapshot=[{...recipes.find(r=>r.id==='egg-congee'),title:'Saved recipe version'}];
 const dishes=emptyDishWeek();dishes[2][1]=[{id:'egg-congee',servings:2}];
 const target={week:'2026-09-21',revision:4,dishes,snapshot};
 const current={week:'2026-09-14',dirty:false,dishes:emptyDishWeek(),revision:0};
 const options={week:target.week,day:2,slot:1,entry:{id:'tofu-rice',servings:1},all:recipes};
 const next=appendToWeek(current,target,options);
 assert.equal(next.dishes[2][1].length,2);assert.equal(target.dishes[2][1].length,1);assert.equal(next.revision,4);assert.equal(next.snapshot,snapshot);
 assert.throws(()=>appendToWeek({...current,dirty:true},target,options),/Save your current/);
 assert.throws(()=>appendToWeek({...current,week:target.week,dirty:true,revision:3},target,options),/has changed/);
 assert.throws(()=>appendToWeek({...next,dirty:true},target,options),/already/);
 const more=appendToWeek({...next,dirty:true},target,{...options,slot:2});assert.equal(more.dishes[2][1].length,2);assert.equal(more.dishes[2][2].length,1);
});
