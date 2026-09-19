import {ingredients} from './wellness-ingredients.mjs';
export const emptyDishWeek=()=>Array.from({length:7},()=>Array.from({length:3},()=>[]));
export function dishWeek(plan){
 if(plan.dishes)return plan.dishes;
 return Array.from({length:7},(_,d)=>Array.from({length:3},(_,s)=>[plan.menu?.[d]?.[s],...(plan.extras?.[d]?.[s]||[])].filter(Boolean).map(id=>({id,servings:plan.servings||1}))));
}
export function validateDishes(value,all){
 if(!Array.isArray(value)||value.length!==7||value.some(row=>!Array.isArray(row)||row.length!==3||row.some(slot=>!Array.isArray(slot)||slot.length>6||new Set(slot.map(x=>x?.id)).size!==slot.length||slot.some(x=>!x||Object.keys(x).some(k=>!['id','servings'].includes(k))||!all.some(r=>r.id===x.id)||!Number.isInteger(x.servings)||x.servings<1||x.servings>4))))throw Error('Choose up to six different dishes per meal, with 1–4 portions each.');
 return value;
}
export function dishIds(dishes){return [...new Set(dishes.flat(2).map(x=>x.id))];}
export function shoppingTotals(dishes,lookup,days=[0,1,2,3,4,5,6],slots=[0,1,2]){
 const totals={};
 days.forEach(d=>slots.forEach(s=>dishes[d][s].forEach(({id,servings})=>{
 const r=lookup(id);if(!r)throw Error('A saved recipe is unavailable. Reload the menu.');
 r.items.forEach(([key,g])=>{totals[key]||={grams:0,uses:[]};totals[key].grams+=g*servings;totals[key].uses.push({day:d,slot:s,title:r.title,servings});});
 })));
 return Object.entries(totals).map(([key,v])=>({key,...v,grams:v.grams,name:ingredients[key].name}));
}
export function foodGroup(key){
 if(['chicken','beef','pork'].includes(key))return 'Meat & poultry';
 if(['fish','prawns'].includes(key))return 'Fish & seafood';
 if(['egg','tofu','milk','mung-beans'].includes(key))return 'Eggs, tofu, beans & milk';
 if(['rice','noodles','flour','oats'].includes(key))return 'Grains & flour';
 if(['oil','soy-sauce','vinegar','sugar','sesame','ginger','garlic'].includes(key))return 'Seasoning';
 return 'Vegetables & fruit';
}
export function validateShopping(value={}){
 if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length>100)throw Error('Invalid shopping checklist.');
 for(const [key,v] of Object.entries(value))if(!Object.hasOwn(ingredients,key)||!v||!['have','bought'].includes(v.state)||!Number.isFinite(v.grams)||v.grams<0||Object.keys(v).some(k=>!['state','grams'].includes(k)))throw Error('Invalid shopping checklist.');
 return value;
}

// Keep a tick only when the ingredient and its unrounded quantity are unchanged.
export function reconcileShopping(marks,before,after){
 const old=new Map(before.map(x=>[x.key,x.grams])),next=new Map(after.map(x=>[x.key,x.grams]));
 return Object.fromEntries(Object.entries(marks).filter(([key,value])=>old.has(key)&&next.has(key)&&value.grams===old.get(key)&&value.grams===next.get(key)));
}
export function appendDish(dishes,day,slot,entry,all){
 validateDishes(dishes,all);
 if(!Number.isInteger(day)||day<0||day>6||!Number.isInteger(slot)||slot<0||slot>2)throw Error('Choose a date and meal.');
 if(dishes[day][slot].some(x=>x.id===entry.id))throw Error('This dish is already in this meal.');
 const next=dishes.map((row,d)=>row.map((cell,s)=>d===day&&s===slot?[...cell,entry]:cell));
 return validateDishes(next,all);
}

// A target read from the account is merged only after explicit user confirmation.
export function appendToWeek(current,target,{week,day,slot,entry,all,days,slots}){
 if(current.dirty&&week!==current.week)throw Error('Save your current working week before adding to a different week. Your draft is unchanged.');
 if(week===current.week&&current.dirty&&target&&target.revision!==current.revision)throw Error('The saved target week has changed. Save or resolve your current draft before appending; nothing was overwritten.');
 const useDraft=week===current.week&&(current.dirty||!target);
 const source=useDraft?current:target||{dishes:emptyDishWeek(),snapshot:[],shoppingState:{},revision:0};
 const original=dishWeek(source),snapshot=source.snapshot||[];
 const lookup=id=>snapshot.find(r=>r.id===id)||all.find(r=>r.id===id);
 const dishes=appendDish(original,day,slot,entry,all);
 return {dishes,snapshot,week,revision:source.revision||0,shoppingState:reconcileShopping(source.shoppingState||{},shoppingTotals(original,lookup,days,slots),shoppingTotals(dishes,lookup,days,slots))};
}
