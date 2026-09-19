import test from 'node:test';
import assert from 'node:assert/strict';
import {recipes,ingredients} from '../lib/wellness-meals.mjs';
import {createWeek,eligibleMeals} from '../lib/meal-library.mjs';
import {excludesIngredient} from '../lib/recipe-taxonomy.mjs';
import {findByIngredients,findByName,pantryKeys} from '../lib/ingredient-finder.mjs';
import {ingredientLabel} from '../lib/ingredient-display.mjs';
import {loadPlannerAccount} from '../lib/planner-account.mjs';
const options={cuisine:'all',maxTime:10000};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status});
test('automatic menus and manual matching share direct and compound exclusions',()=>{
 for(const avoid of [['egg'],['flour'],['egg','flour']]){
  const menu=createWeek(recipes,{...options,avoid}).menu;
  const allowed=new Set(findByIngredients(recipes,[],{...options,avoid}).map(x=>x.recipe.id));
  assert.ok(menu.flat().every(id=>allowed.has(id)));
  for(const r of eligibleMeals(recipes,'main',{...options,avoid}))assert.equal(excludesIngredient(r,avoid),false);
 }
 assert.throws(()=>createWeek(recipes,{...options,avoid:Object.keys(ingredients)}),/No meals/);
});
test('pantry-only searches do not match and mixed searches require the entered main ingredient',()=>{
 for(const keys of [['oil'],['garlic','soy-sauce'],[...pantryKeys,'sesame']])assert.deepEqual(findByIngredients(recipes,keys,options),[]);
 const result=findByIngredients(recipes,['oil','egg'],options);
 assert.ok(result.length>0);assert.ok(result.every(x=>x.recipe.items.some(([k])=>k==='egg')));
 assert.equal(findByName(recipes,'',options).length,80);
 assert.ok(findByIngredients(recipes,['tofu'],{...options,pantry:pantryKeys}).every(x=>x.matched.includes('tofu')));
});
test('short ingredient labels retain critical form and do not change nutrition records',()=>{
 assert.equal(ingredientLabel('rice'),'White rice (dry)');assert.match(ingredientLabel('noodles'),/Egg.*dry/);assert.match(ingredientLabel('milk'),/Semi-skimmed/);
 assert.equal(ingredients.rice.name,'Rice, white, long grain, raw');assert.equal(ingredients.rice.code,'11-861');
 for(const key of Object.keys(ingredients))assert.ok(ingredientLabel(key).length<=ingredients[key].name.length);
});
test('initial account loading remains pending until delayed saved weeks arrive',async()=>{
 let deliver;const delayed=new Promise(resolve=>{deliver=resolve;});let ready=false,calls=0;
 const pending=loadPlannerAccount({fetcher:async(url,opts)=>{calls++;if(url.endsWith('/session'))return json({authenticated:true,csrf:'test-csrf'});assert.equal(opts.headers['x-csrf-token'],'test-csrf');return delayed;}}).finally(()=>{ready=true;});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,2);assert.equal(ready,false);
 deliver(json({plans:[{week:'2026-09-21'}]}));assert.deepEqual((await pending).plans,[{week:'2026-09-21'}]);assert.equal(ready,true);
});
test('timeout unlocks loading and ignores even a non-cooperative late response',async()=>{
 let deliver,requestSignal;const delayed=new Promise(resolve=>{deliver=resolve;});let applied=false;
 const pending=loadPlannerAccount({timeoutMs:15,fetcher:async(url,opts)=>{requestSignal=opts.signal;return delayed;}}).then(()=>{applied=true;});
 await assert.rejects(pending,/timed out/);assert.equal(requestSignal.aborted,true);
 deliver(json({authenticated:false}));await new Promise(resolve=>setImmediate(resolve));assert.equal(applied,false);
});
test('unmount cancellation, failed list and anonymous loading settle without unsafe data',async()=>{
 const controller=new AbortController();const waiting=loadPlannerAccount({signal:controller.signal,fetcher:()=>new Promise(()=>{})});controller.abort();await assert.rejects(waiting);
 assert.deepEqual(await loadPlannerAccount({fetcher:async()=>json({authenticated:false})}),{authenticated:false,plans:[]});
 await assert.rejects(()=>loadPlannerAccount({fetcher:async()=>json({},503)}),/Cannot check/);
 await assert.rejects(()=>loadPlannerAccount({fetcher:async url=>url.endsWith('/session')?json({authenticated:true}):json({error:'unavailable'},503)}),/Cannot load/);
});
