import {dishWeek,validateDishes,dishIds,validateShopping} from './dish-plan.mjs';
import {recipes} from './wellness-meals.mjs';
import {validateMealPlan,emptyExtras} from './meal-library.mjs';
import {DomainError,exactKeys} from './member-domain.mjs';
export async function listMealPlans(db,user){return (await db.prepare('SELECT * FROM meal_plans WHERE user_id=? ORDER BY week DESC LIMIT 60').bind(user).all()).results.map(p=>({...p,menu:JSON.parse(p.menu),snapshot:JSON.parse(p.snapshot),extras:JSON.parse(p.extras||'null')||emptyExtras(),dishes:JSON.parse(p.dishes||'null'),shoppingState:JSON.parse(p.shopping_state||'null')||{}}));}
export async function writeMealPlan(db,user,d){
 exactKeys(d,['op','menu','servings','week','revision','extras','dishes','shoppingState']);
 if(d.op==='list')return {plans:await listMealPlans(db,user)};
 if(!['save','delete'].includes(d.op)||!Number.isInteger(d.revision)||d.revision<0)throw new DomainError('INVALID_MEAL_PLAN','Reload your saved menu before editing.');
 if(d.op==='delete'){
  if(typeof d.week!=='string')throw new DomainError('INVALID_MEAL_PLAN','Choose a saved week.');
  const r=await db.prepare('DELETE FROM meal_plans WHERE user_id=? AND week=? AND revision=?').bind(user,d.week,d.revision).run();
  if(!r.meta.changes)throw new DomainError('MENU_CHANGED','This menu changed. Reload before deleting.',409);
  return {ok:true};
 }
 let clean;try{if(d.dishes){validateDishes(d.dishes,recipes);validateShopping(d.shoppingState);const dateCheck={...d,menu:Array.from({length:7},()=>['banana-oats','tofu-rice','tomato-egg']),extras:emptyExtras()};validateMealPlan(dateCheck,recipes);clean={week:d.week,servings:d.servings,menu:d.dishes.map(row=>row.map(slot=>slot[0]?.id||'')),extras:emptyExtras(),dishes:d.dishes,shoppingState:d.shoppingState||{}};}else clean=validateMealPlan(d,recipes);}catch(e){throw new DomainError('INVALID_MEAL_PLAN',e.message);}
 const previous=await db.prepare('SELECT snapshot FROM meal_plans WHERE user_id=? AND week=? AND revision=?').bind(user,clean.week,d.revision).first();
 const retained=previous?JSON.parse(previous.snapshot):[];
 const snapshot=JSON.stringify(dishIds(dishWeek(clean)).map(id=>retained.find(r=>r.id===id)||({...recipes.find(r=>r.id===id),version:recipes.find(r=>r.id===id).version||'1'})));
 const now=new Date().toISOString();let r;
 if(d.revision===0)r=await db.prepare('INSERT OR IGNORE INTO meal_plans(id,user_id,week,servings,menu,snapshot,updated_at,extras,dishes,shopping_state) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM meal_plans WHERE user_id=?)<60').bind(crypto.randomUUID(),user,clean.week,clean.servings,JSON.stringify(clean.menu),snapshot,now,JSON.stringify(clean.extras),JSON.stringify(clean.dishes||null),JSON.stringify(clean.shoppingState||{}),user).run();
 else r=await db.prepare('UPDATE meal_plans SET servings=?,menu=?,snapshot=?,extras=?,dishes=?,shopping_state=?,revision=revision+1,updated_at=? WHERE user_id=? AND week=? AND revision=?').bind(clean.servings,JSON.stringify(clean.menu),snapshot,JSON.stringify(clean.extras),JSON.stringify(clean.dishes||null),JSON.stringify(clean.shoppingState||{}),now,user,clean.week,d.revision).run();
 if(!r.meta.changes)throw new DomainError('MENU_CHANGED','Reload saved menus before saving. Keep at most 60 weeks.',409);
 return {ok:true,plans:await listMealPlans(db,user)};
}
