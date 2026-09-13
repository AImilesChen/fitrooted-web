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
 return Object.entries(totals).map(([key,v])=>({key,...v,grams:Math.round(v.grams),name:ingredients[key].name}));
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
