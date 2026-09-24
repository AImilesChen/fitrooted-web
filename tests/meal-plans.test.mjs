import {emptyDishWeek,dishWeek,validateDishes,shoppingTotals,validateShopping} from '../lib/dish-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {recipes,catalogRecipes,shoppingList,nutrition} from '../lib/wellness-meals.mjs';
import {createWeek,eligibleMeals,mealCandidates,mondayForDate,validateMealPlan,mealQuestion} from '../lib/meal-library.mjs';
import {listMealPlans,writeMealPlan} from '../lib/meal-store.mjs';
import {solarTerms} from '../lib/solar-terms.mjs';
import {routeMap} from '../lib/routes.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';
import {appendToWeek} from '../lib/dish-plan.mjs';
function db(){const sql=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));for(const id of ['a','b'])sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id,'2026-01-01');return {sql,prepare:q=>({bind:(...v)=>({run:async()=>({meta:{changes:Number(sql.prepare(q).run(...v).changes)}}),first:async()=>sql.prepare(q).get(...v)||null,all:async()=>({results:sql.prepare(q).all(...v)})})})};}
test('two authenticated sessions save, append and reload ticks, with stale updates rejected',async()=>{
 const DB=db();try{
  DB.sql.prepare('UPDATE users SET adult_confirmed_at=?,consent_version=? WHERE id=?').run('2026-09-13',CONSENT_VERSION,'a');
  for(const token of ['c','d'])DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token.repeat(64)),'a','2099-01-01T00:00:00Z','csrf-'+token);
  const env={DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
  const request=(token,body)=>handleMember(new Request('https://fitrooted.com/api/meal-plans',{method:'POST',headers:{cookie:'__Host-fitrooted='+token.repeat(64),origin:'https://fitrooted.com','x-csrf-token':'csrf-'+token,'content-type':'application/json'},body:JSON.stringify(body)}),env);
  const dishes=emptyDishWeek();dishes[0][1]=[{id:'mushroom-steamed-chicken',servings:2}];
  const shoppingState={chicken:{state:'bought',grams:300}};
  assert.equal((await request('c',{op:'save',dishes,week:'2026-09-21',servings:2,revision:0,shoppingState})).status,200);
  const first=(await (await request('d',{op:'list'})).json()).plans[0];assert.deepEqual(first.shoppingState,shoppingState);
  const next=appendToWeek({week:'2026-09-14',dirty:false,dishes:emptyDishWeek()},first,{week:first.week,day:0,slot:1,entry:{id:'garlic-broccoli',servings:1},all:recipes});
  const payload={op:'save',week:next.week,dishes:next.dishes,servings:2,revision:next.revision,shoppingState:next.shoppingState};
  assert.equal((await request('d',payload)).status,200);
  const reloaded=(await (await request('c',{op:'list'})).json()).plans[0];assert.equal(reloaded.dishes[0][1].length,2);assert.deepEqual(reloaded.shoppingState,shoppingState);assert.equal(reloaded.snapshot.length,2);
  assert.equal((await request('c',payload)).status,409);
  assert.deepEqual((await (await request('d',{op:'list'})).json()).plans[0],reloaded);
 }finally{DB.sql.close();}
});
test('curated catalogue has illustrated independent methods, valid routes and honest repeat handling',()=>{
 assert.equal(catalogRecipes.filter(r=>r.cuisine==='chinese').length,60);
 assert.equal(catalogRecipes.length,80);
 assert.equal(catalogRecipes.filter(r=>r.kind==='breakfast').length,20);
 assert.ok(new Set(catalogRecipes.map(r=>r.method)).size>=20);
 for(const r of catalogRecipes){assert.ok(!r.legacy);assert.ok(r.image?existsSync(new URL('../public/images/wellness/'+r.image+'.webp',import.meta.url)):r.family==='oat porridge');assert.ok(routeMap.has('/knowledge/chinese-wellness/recipes/'+r.id));assert.ok(nutrition(r).kcal>0);assert.ok(mealQuestion(r).length<=1200);}
 const first=createWeek(recipes);assert.equal(new Set(first.menu.flat()).size,21);assert.deepEqual(first.warnings,[]);
 const second=createWeek(recipes,{},first.menu.flat());assert.equal(new Set(second.menu.flat()).size,21);assert.ok(Array.isArray(second.warnings));
 assert.ok(new Set([...first.menu.flat(),...second.menu.flat()]).size>21);
 const chinese=createWeek(recipes,{cuisine:'chinese'});assert.equal(new Set(chinese.menu.flat()).size,21);assert.ok(chinese.menu.flat().every(id=>recipes.find(r=>r.id===id).cuisine==='chinese'));
 assert.notDeepEqual(createWeek(recipes,{},[],1).menu,first.menu);
 assert.equal(solarTerms.length,24);for(const t of solarTerms)assert.ok(routeMap.has('/knowledge/chinese-wellness/solar-terms/'+t.id));
 const legacy=recipes.find(r=>r.legacy);assert.ok(routeMap.has('/knowledge/chinese-wellness/recipes/'+legacy.id));assert.ok(!eligibleMeals(recipes,legacy.kind).includes(legacy));
});
test('meal candidates rotate, retain access to all dishes and avoid the same-day choice',()=>{
 const menu=createWeek(recipes).menu;
 const lunch=mealCandidates(recipes,menu,0,1),dinner=mealCandidates(recipes,menu,0,2),tuesday=mealCandidates(recipes,menu,1,1);
 assert.equal(lunch.length,41);assert.equal(new Set(lunch.map(r=>r.id)).size,41);assert.ok(!lunch.some(r=>r.id==='tofu-oat-patties'));assert.equal(mealCandidates(recipes,menu,0,1,{maxTime:10000}).length,43);
 assert.notDeepEqual(lunch.slice(0,5).map(r=>r.id),dinner.slice(0,5).map(r=>r.id));
 assert.notDeepEqual(lunch.slice(0,5).map(r=>r.id),tuesday.slice(0,5).map(r=>r.id));
 assert.ok(!lunch.slice(0,5).some(r=>menu[0].includes(r.id)));
 assert.ok(mealCandidates(recipes,menu,0,0,{},'pancakes').every(r=>r.title.toLowerCase().includes('pancakes')));
 assert.equal(mondayForDate('2026-09-16'),'2026-09-14');assert.equal(mondayForDate('2026-09-14'),'2026-09-14');assert.equal(mondayForDate('bad'),'');
});
test('filters honour ingredients and time; shortages are explicit, shopping scales and substitutions change totals',()=>{const p={style:'plant',maxTime:20,avoid:['mushroom']};for(const r of eligibleMeals(recipes,'main',p)){assert.ok(!r.items.some(([k])=>['egg','milk','noodles','mushroom'].includes(k)));assert.ok(r.time<=20);}assert.throws(()=>createWeek(recipes,{maxTime:1}));const first=createWeek(recipes,{maxTime:30,style:'plant'});const next=createWeek(recipes,{maxTime:30,style:'plant'},first.menu.flat());assert.ok(next.warnings.length);const a=shoppingList(first.menu,1),b=shoppingList(first.menu,4);assert.deepEqual(b,a.map(([k,g])=>[k,g*4]));assert.throws(()=>validateMealPlan({menu:first.menu,week:'2026-09-15',servings:1},recipes));assert.throws(()=>validateMealPlan({menu:[['bad']],week:'2026-09-14',servings:1},recipes));});
test('saved menus isolate owners, reject stale writes, retain snapshots and cascade on account deletion',async()=>{const store=db();try{const menu=createWeek(recipes).menu;const data={op:'save',week:'2026-09-14',servings:2,menu,revision:0};await writeMealPlan(store,'a',data);assert.equal((await listMealPlans(store,'b')).length,0);const saved=(await listMealPlans(store,'a'))[0];assert.equal(saved.snapshot.length,21);assert.equal(saved.snapshot[0].steps.length>=3,true);await assert.rejects(()=>writeMealPlan(store,'b',{op:'delete',week:data.week,revision:1}));await assert.rejects(()=>writeMealPlan(store,'a',data));await writeMealPlan(store,'a',{...data,servings:4,revision:1});await assert.rejects(()=>writeMealPlan(store,'a',{...data,revision:1}));await assert.rejects(()=>writeMealPlan(store,'a',{...data,weight:70}));assert.equal((await listMealPlans(store,'a'))[0].servings,4);store.sql.prepare('DELETE FROM users WHERE id=?').run('a');assert.equal((await listMealPlans(store,'a')).length,0);}finally{store.sql.close();}});
test('meal endpoint enforces login, origin, CSRF and validates before saving and loading',async()=>{const DB=db();try{DB.sql.prepare('UPDATE users SET adult_confirmed_at=?,consent_version=? WHERE id=?').run('2026-09-13',CONSENT_VERSION,'a');DB.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256('a'.repeat(64)),'a','2099-01-01T00:00:00Z','csrf');const env={DB,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};const data={op:'save',menu:createWeek(recipes).menu,servings:1,week:'2026-09-14',revision:0};const req=(body=data,headers={})=>new Request('https://fitrooted.com/api/meal-plans',{method:'POST',headers:{cookie:'__Host-fitrooted='+'a'.repeat(64),origin:'https://fitrooted.com','x-csrf-token':'csrf','content-type':'application/json',...headers},body:JSON.stringify(body)});assert.equal((await handleMember(req(data,{cookie:''}),env)).status,401);assert.equal((await handleMember(req(data,{'x-csrf-token':'wrong'}),env)).status,403);assert.equal((await handleMember(req(data,{origin:'https://other.example'}),env)).status,403);assert.equal((await handleMember(req(),env)).status,200);const res=await handleMember(req({op:'list'}),env);assert.equal((await res.json()).plans.length,1);}finally{DB.sql.close();}});

test('sides and desserts survive save, update and reload without becoming a main meal',async()=>{const store=db();try{const menu=createWeek(recipes).menu;const extras=Array.from({length:7},()=>Array.from({length:3},()=>[]));extras[0][1]=['garlic-broccoli','steamed-pear'];const data={op:'save',week:'2026-09-21',servings:2,menu,extras,revision:0};await writeMealPlan(store,'a',data);let saved=(await listMealPlans(store,'a'))[0];assert.deepEqual(saved.extras,extras);assert.equal(saved.snapshot.length,23);await writeMealPlan(store,'a',{...data,servings:3,revision:1});saved=(await listMealPlans(store,'a'))[0];assert.equal(saved.servings,3);assert.deepEqual(saved.extras,extras);const bad=structuredClone(extras);bad[0][1].push('steamed-milk-egg');await assert.rejects(()=>writeMealPlan(store,'a',{...data,extras:bad,revision:2}));const wrong=structuredClone(menu);wrong[0][1]='steamed-pear';assert.throws(()=>validateMealPlan({...data,menu:wrong},recipes));assert.equal((await listMealPlans(store,'b')).length,0);}finally{store.sql.close();}});

test('multi-dish plans retain portions, snapshots and shopping state across save and reload',async()=>{const store=db();try{
 const dishes=emptyDishWeek();dishes[2][2]=[{id:'mushroom-steamed-chicken',servings:2},{id:'garlic-broccoli',servings:2}];
 const totals=shoppingTotals(dishes,id=>recipes.find(r=>r.id===id));assert.equal(totals.find(x=>x.key==='chicken').grams,300);assert.ok(!totals.some(x=>x.key==='rice'));assert.equal(shoppingTotals(dishes,id=>recipes.find(r=>r.id===id),[0],[2]).length,0);
 const shoppingState={chicken:{state:'bought',grams:300}};const data={op:'save',dishes,week:'2026-09-28',servings:2,revision:0,shoppingState};await writeMealPlan(store,'a',data);
 let saved=(await listMealPlans(store,'a'))[0];assert.deepEqual(saved.dishes,dishes);assert.deepEqual(saved.shoppingState,shoppingState);assert.equal(saved.snapshot.length,2);assert.equal((await listMealPlans(store,'b')).length,0);
 // Simulate a prior saved edition; editing portions must not silently replace it.
 const snapshots=saved.snapshot;snapshots[0].title='Earlier saved edition';store.sql.prepare('UPDATE meal_plans SET snapshot=? WHERE user_id=?').run(JSON.stringify(snapshots),'a');
 dishes[2][2][0].servings=3;await writeMealPlan(store,'a',{...data,dishes,revision:1});saved=(await listMealPlans(store,'a'))[0];assert.equal(saved.snapshot[0].title,'Earlier saved edition');assert.equal(saved.dishes[2][2][0].servings,3);
 await assert.rejects(()=>writeMealPlan(store,'a',{...data,revision:1}));await assert.rejects(()=>writeMealPlan(store,'b',{op:'delete',week:data.week,revision:2}));
 }finally{store.sql.close();}});
test('empty weeks, legacy menus, per-dish bounds and shopping validation are explicit',()=>{
 const empty=emptyDishWeek();assert.deepEqual(validateDishes(empty,recipes),empty);
 const converted=dishWeek({menu:createWeek(recipes).menu,servings:2});assert.equal(converted.flat(2).length,21);assert.ok(converted.flat(2).every(x=>x.servings===2));
 const invalid=emptyDishWeek();invalid[0][0]=[{id:'not-real',servings:1}];assert.throws(()=>validateDishes(invalid,recipes));invalid[0][0]=[{id:'garlic-broccoli',servings:0}];assert.throws(()=>validateDishes(invalid,recipes));invalid[0][0]=[{id:'garlic-broccoli',servings:1},{id:'garlic-broccoli',servings:2}];assert.throws(()=>validateDishes(invalid,recipes));assert.throws(()=>validateShopping({rice:{state:'invalid',grams:10}}));
});
test('standalone revisions remove accompaniments from nutrition and retain versioned images',()=>{
 for(const id of ['mushroom-steamed-chicken','ginger-steamed-fish','broccoli-beef-rice','tomato-egg','cabbage-tofu']){const r=recipes.find(x=>x.id===id);assert.ok(!r.items.some(([k])=>k==='rice'));assert.ok(!r.title.includes('with rice'));assert.ok(r.image.endsWith('-dish')||id==='mushroom-steamed-chicken'&&r.image==='mushroom-steamed-chicken-v2');assert.equal(r.version,'2026-09-13.4');}
 const egg=recipes.find(x=>x.id==='steamed-egg-breakfast');assert.deepEqual(egg.items,[['egg',100]]);
 assert.ok(recipes.find(x=>x.id==='shrimp-egg-rice').items.some(([k])=>k==='rice'));
});
