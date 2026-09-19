import {fitsTime} from './recipe-preparation.mjs';
import {excludesIngredient} from './recipe-taxonomy.mjs';
import {ingredients} from './wellness-ingredients.mjs';
const names={oats:'oats',rice:'rice',noodles:'egg noodles',egg:'egg',tofu:'tofu',spinach:'spinach',carrot:'carrot',broccoli:'broccoli',cabbage:'Chinese cabbage',mushroom:'mushroom',peas:'peas',tomato:'tomato'};
const pairs=[['spinach','carrot'],['broccoli','carrot'],['mushroom','cabbage'],['peas','carrot'],['tomato','spinach'],['broccoli','mushroom'],['cabbage','carrot'],['peas','mushroom'],['tomato','cabbage'],['spinach','mushroom']];
// Original ingredient combinations, not transcriptions or kitchen-tested book recipes.
export const mealCombinations=[];
for(const kind of ['breakfast','main'])for(const grain of (kind==='breakfast'?['oats','rice']:['rice','noodles','oats']))for(const protein of ['egg','tofu'])for(const [index,veg] of pairs.entries()){
 const porridge=grain==='oats'||(kind==='breakfast'&&grain==='rice');
 const title=`${names[protein][0].toUpperCase()+names[protein].slice(1)}, ${veg.map(v=>names[v]).join(' & ')} ${porridge?names[grain]+' porridge':grain==='rice'?'rice bowl':'noodle bowl'}`;
 const id=`${kind}-${grain}-${protein}-${veg.join('-')}`;
 const items=[[grain,kind==='breakfast'?50:75],[protein,protein==='egg'?100:180],...veg.map(v=>[v,kind==='breakfast'?60:100]),['oil',5]];
 mealCombinations.push({id,title,kind,time:grain==='rice'?(porridge?45:30):20,version:'2026-09-13.1',family:`${protein} ${porridge?'porridge':grain+' bowl'}`,season:['spring','summer','autumn','winter'][Math.floor(index/3)%4],items,
 steps:[`Measure ${names[grain]} dry. ${porridge?`Simmer with ${grain==='rice'?'about 500':'about 300'} ml water per serving, stirring often, until ${grain==='rice'?'the rice breaks down and is soft (about 35–40 minutes)':'the oats are soft (follow the package time)'}. Add boiling water if it becomes too thick.`:'Cook in water according to the package, then drain if needed.'}`,
 `Wash and chop ${veg.map(v=>names[v]).join(' and ')} into small, even pieces. ${veg.includes('peas')?'Cook frozen peas according to their package. ':''}Warm the measured oil in a pan, add the vegetables and 2 tablespoons of water per serving. Cover and cook for about 5–8 minutes, stirring, until tender; add water to prevent sticking.`,
 protein==='egg'?'Beat the eggs without shells. Add to the hot vegetables and stir over heat until fully set with no runny egg remaining.':'Prepare the tofu according to its package. The quantity here is steamed edible weight; cut into cubes, add to the vegetables and heat until steaming hot throughout.',
 `Combine with the cooked ${names[grain]}. ${porridge?'Stir gently, adding hot water to your preferred consistency.':'Mix gently and serve.'} Serve immediately. Timings vary with equipment; check food is cooked throughout.`],
 allergens:[protein==='egg'?'Egg':'Soy',grain==='noodles'?'Wheat, egg':grain==='oats'?'Oats; check gluten labelling':''].filter(Boolean).join('; '),
 note:'Original FitRooted cooking combination, not a recipe reproduced from a book. Cook fresh where practical. Refrigerate cooled leftovers within two hours and use within 48 hours or freeze. Rice: cool ideally within one hour, refrigerate no longer than one day, reheat once until steaming hot. Follow stricter package instructions.'});
}
export function eligibleMeals(all,kind,{maxTime=60,avoid=[],style='any',cuisine='all'}={}){return all.filter(r=>!r.legacy&&(cuisine==='all'||r.cuisine===cuisine)&&r.kind===kind&&fitsTime(r,maxTime)&&!excludesIngredient(r,avoid)&&(style!=='plant'||!r.items.some(([k])=>['egg','milk','noodles','chicken','beef','pork','fish','prawns'].includes(k))));}
const rotate=(items,offset)=>{if(!items.length)return [];const n=((offset%items.length)+items.length)%items.length;return [...items.slice(n),...items.slice(0,n)];};
// Rotate by day AND meal; never hide the complete library. Unused dishes come
// first, with the other main meal of the same day placed last.
export function mealCandidates(all,menu,day,slot,prefs={},query=''){
 const used=new Set(menu.flat()),other=menu[day]?.[slot===1?2:1],current=menu[day]?.[slot];
 const pool=eligibleMeals(all,slot===0?'breakfast':'main',prefs);
 const search=query.trim().toLowerCase();
 const filtered=pool.filter(r=>!search||[r.title,r.chinese,r.method,...r.items.map(([k])=>k)].join(' ').toLowerCase().includes(search));
 const rank=r=>r.id===current?4:r.id===other?3:used.has(r.id)?2:0;
 return [0,2,3,4].flatMap(group=>rotate(filtered.filter(r=>rank(r)===group),day*3+slot*7));
}
export function mondayForDate(value=new Date()){
 const date=typeof value==='string'?new Date(value+'T12:00:00'):new Date(value);
 if(Number.isNaN(date.getTime()))return '';
 date.setDate(date.getDate()-((date.getDay()+6)%7));
 return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function createWeek(all,preferences={},recent=[],offset=0){
 const menu=[],used=new Set(),counts=new Map(),warnings=new Set();
 for(const id of recent)counts.set(id,(counts.get(id)||0)+1);
 for(let d=0;d<7;d++){
  const day=[];
  for(let m=0;m<3;m++){
   let pool=rotate(eligibleMeals(all,m===0?'breakfast':'main',preferences),offset+d*3+m*7);
   if(!pool.length)throw Error('No meals match these choices. Allow more time or fewer exclusions.');
   if(preferences.variety==='simple')pool=pool.slice(0,Math.min(4,pool.length));
   const previous=menu[d-1]?.map(id=>all.find(r=>r.id===id));
   const rank=r=>(r.cuisine==='chinese'?0:20)+(previous?.some(p=>p?.protein===r.protein)?3:0)+(day.some(id=>all.find(p=>p.id===id)?.method===r.method)?5:0)+(used.has(r.id)?1000:0)+(day.includes(r.id)?10000:0)+(counts.get(r.id)||0);
   pool.sort((a,b)=>rank(a)-rank(b));
   const r=pool[0];
   if(used.has(r.id))warnings.add('Some dishes repeat because the matching recipe collection is limited.');
   else if(counts.has(r.id))warnings.add('Some dishes appeared in earlier saved weeks; the least-used choices are prioritised.');
   day.push(r.id);used.add(r.id);
  }
  menu.push(day);
 }
 return {menu,warnings:[...warnings]};
}
export function validateMealPlan(d,all){if(!Array.isArray(d.menu)||d.menu.length!==7||d.menu.some(day=>!Array.isArray(day)||day.length!==3||day.some((id,i)=>!all.some(r=>r.id===id&&r.kind===(i===0?'breakfast':'main')))))throw Error('Choose seven days of valid breakfast, lunch and dinner options.');if(!Number.isInteger(d.servings)||d.servings<1||d.servings>4)throw Error('Choose 1–4 servings.');if(typeof d.week!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.week)||Number.isNaN(Date.parse(d.week))||new Date(d.week).toISOString().slice(0,10)!==d.week)throw Error('Choose a valid starting date.');if(new Date(d.week).getUTCDay()!==1)throw Error('Choose a Monday as the start of your week.');return {menu:d.menu,servings:d.servings,week:d.week,extras:validateExtras(d.extras,all)};}
export function mealQuestion(r){return `Help me understand the cooking steps for ${r.title}. One serving uses ${r.items.map(([k,g])=>`${g}g ${ingredients[k].name}`).join(', ')}. Method: ${r.steps.join(' ')} What practical preparation tip should I know?`.slice(0,1200);}

export function emptyExtras(){return Array.from({length:7},()=>Array.from({length:3},()=>[]));}
export function validateExtras(extras,all){
 const value=extras??emptyExtras();
 const validIds=ids=>Array.isArray(ids)&&ids.length<=2&&new Set(ids).size===ids.length&&ids.every(id=>all.some(r=>r.id===id&&['side','dessert'].includes(r.kind)));
 if(!Array.isArray(value)||value.length!==7||!value.every(row=>Array.isArray(row)&&row.length===3&&row.every(validIds)))throw Error('Choose at most two valid sides or desserts per meal.');
 return value;
}
