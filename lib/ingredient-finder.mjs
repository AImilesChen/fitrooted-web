import {fitsTime,matchesTechnique} from './recipe-preparation.mjs';
import {ingredients} from './wellness-ingredients.mjs';
import {typesFor,mealsFor,excludesIngredient} from './recipe-taxonomy.mjs';
export const ingredientAliases={oats:['燕麦','oats','oat'],rice:['大米','米','rice'],egg:['鸡蛋','蛋','eggs','egg'],tofu:['豆腐','tofu'],tomato:['番茄','西红柿','tomatoes','tomato'],carrot:['胡萝卜','carrots','carrot'],broccoli:['西兰花','broccoli'],cabbage:['白菜','大白菜','cabbage'],mushroom:['蘑菇','mushrooms','mushroom'],milk:['牛奶','milk'],banana:['香蕉','banana'],apple:['苹果','apple'],oil:['食用油','油','oil'],peas:['豌豆','peas'],spinach:['菠菜','spinach'],noodles:['鸡蛋面','面条','noodles'],chicken:['鸡肉','鸡胸肉','鸡','chicken'],beef:['牛肉','beef'],pork:['猪肉','里脊','pork'],fish:['鳕鱼','鱼','cod','fish'],prawns:['虾仁','虾','shrimp','prawns','prawn'],ginger:['生姜','姜','ginger'],garlic:['大蒜','蒜','garlic'],'spring-onion':['小葱','葱','scallions','scallion','spring onion'],'soy-sauce':['酱油','生抽','soy sauce'],pumpkin:['南瓜','pumpkin'],flour:['面粉','flour'],cucumber:['黄瓜','cucumber'],aubergine:['茄子','eggplant','aubergine'],potato:['土豆','马铃薯','potatoes','potato'],sugar:['白糖','糖','sugar'],pear:['梨','pears','pear'],sweetcorn:['玉米','corn','sweetcorn'],vinegar:['醋','vinegar']};
Object.assign(ingredientAliases,{'mung-beans':['绿豆','mung beans','mung bean'],beansprouts:['豆芽','bean sprouts','beansprouts'],celery:['芹菜','celery'],radish:['白萝卜','萝卜','daikon','radish'], 'sweet-potato':['红薯','地瓜','sweet potatoes','sweet potato'],sesame:['芝麻','sesame']});
export const pantryKeys=['oil','soy-sauce','vinegar','sugar','garlic','ginger','spring-onion'];
export const principalIngredientKeys=keys=>keys.filter(k=>!pantryKeys.includes(k)&&k!=='sesame');
export const categories=['Breakfast','Hot dishes','Cold dishes','Soups','Rice & noodles','Vegetable sides','Desserts & snacks'];
export const proteinLabels={grains:'Grains & oats',vegetables:'Vegetables',fruit:'Fruit',tofu:'Tofu & beans',egg:'Eggs',chicken:'Poultry',beef:'Beef',pork:'Pork',fish:'Fish',prawns:'Prawns & seafood'};
// Maintained title aliases, tied to existing recipe identities.
export const recipeNameAliases={'mushroom-steamed-chicken':['香菇蒸鸡','冬菇蒸鸡'],'tomato-egg-noodle-soup':['番茄鸡蛋面','西红柿鸡蛋面'],'scallion-flatbread':['葱油饼','scallion pancake']};
// Name searches are literal catalogue searches, not inferred ingredient matches.
export function findByName(all,query,options={}){
 const words=query.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
 return findByIngredients(all,[],options).filter(({recipe:r})=>{
  const title=[r.title,r.chinese,r.id.replaceAll('-',' '),...(recipeNameAliases[r.id]||[])].filter(Boolean).join(' ').normalize('NFKC').toLowerCase();
  return words.every(word=>title.includes(word));
 }).sort((a,b)=>Number([b.recipe.title,b.recipe.chinese,...(recipeNameAliases[b.recipe.id]||[])].some(t=>t?.normalize('NFKC').toLowerCase()===query.normalize('NFKC').toLowerCase().trim()))-Number([a.recipe.title,a.recipe.chinese,...(recipeNameAliases[a.recipe.id]||[])].some(t=>t?.normalize('NFKC').toLowerCase()===query.normalize('NFKC').toLowerCase().trim())));
}
export function parseIngredients(input){
 let remainder=input.normalize('NFKC').toLowerCase().trim();const keys=[],forms=[];
 remainder=remainder.replace(/熟米饭|米饭|\bcooked rice\b/gu,word=>{forms.push(word+' (cooked rice; this catalogue measures dry rice)');return ' ';});
 const aliases=Object.entries(ingredientAliases).flatMap(([key,values])=>values.map(alias=>({key,alias}))).sort((a,b)=>b.alias.length-a.alias.length);
 for(const {key,alias} of aliases){const re=new RegExp(/^[a-z ]+$/.test(alias)?'\\b'+alias+'\\b':alias,'gu');if(re.test(remainder)){keys.push(key);remainder=remainder.replace(re,' ');}}
 const unknown=remainder.split(/[,，、;；\n]+/).map(s=>s.replace(/\b(and|i|have|some)\b|我有|还有|和|一些|有/gi,'').trim()).filter(Boolean);
 return {keys:[...new Set(keys)],unknown:[...forms,...unknown]};
}
export function findByIngredients(all,keys,{pantry=[],maxTime=60,category='all',meal='all',protein='all',cuisine='chinese',avoid=[],style='any',season='all',technique='all'}={}){
 const available=new Set([...keys,...pantry]);
 const principal=principalIngredientKeys(keys);
 return all.filter(r=>!r.legacy&&(cuisine==='all'||r.cuisine===cuisine)&&fitsTime(r,maxTime)&&matchesTechnique(r,technique)&&(season==='all'||r.seasons?.includes(season))&&(category==='all'||typesFor(r).includes(category)||(category==='Breakfast'&&r.kind==='breakfast'))&&(meal==='all'||mealsFor(r).includes(meal))&&(protein==='all'||r.protein===protein)&&!excludesIngredient(r,avoid)&&!r.items.some(([k])=>(style==='plant'&&['egg','milk','noodles','chicken','beef','pork','fish','prawns'].includes(k))))
 .map(r=>({recipe:r,matched:r.items.filter(([k])=>keys.includes(k)).map(([k])=>k),missing:r.items.filter(([k])=>!available.has(k)).map(([k])=>k)}))
 .filter(r=>!keys.length||r.matched.some(k=>principal.includes(k)))
 .sort((a,b)=>keys.length?(a.missing.length-b.missing.length)||(b.matched.length-a.matched.length)||(a.missing.length-b.missing.length)||(a.recipe.time-b.recipe.time):0);
}
export function ingredientQuestion(keys,results,detail=''){
 return ('Help me plan Chinese home cooking with '+keys.map(k=>ingredients[k].name).join(', ')+'. My question: '+detail+'. Catalogue matches: '+results.slice(0,3).map(({recipe:r,missing})=>r.title+' [recipe ID '+r.id+']; missing: '+missing.map(k=>ingredients[k].name).join(', ')).join('. ')+'. Use these catalogue matches as starting points; clearly label any proposed variation. Do not invent a catalogue recipe, image, nutrient number or medicinal effect. Ask if quantities or equipment are unclear.').slice(0,1200);
}
