import {gapRecipes} from './recipe-gap-additions.mjs';
import {reviewedPreparation} from './recipe-preparation.mjs';
import expanded from './chinese-expanded.json' with {type:'json'};
import revisions from './recipe-revisions.json' with {type:'json'};
import {chineseRecipes} from './chinese-recipes.mjs';
import {mealCombinations} from './meal-library.mjs';
import {curatedMeals} from './curated-meals.mjs';
import {ingredients} from './wellness-ingredients.mjs';
export {ingredients};
const recipe=(id,title,kind,time,items,steps,allergens,note='Cook fresh where practical. Use the storage guidance above for leftovers. Quantities are a recipe example; adjust portions to your needs.')=>({id,title,kind,time,items,steps,allergens,note});
export const recipes=[
 recipe('banana-oats','Banana milk oats','breakfast',10,[['oats',50],['milk',200],['banana',100]],['Simmer oats with the milk in a saucepan, stirring; add water if needed to prevent sticking. Follow the oats package cooking instructions.','Peel and slice the banana.','Serve oats with banana.'], 'Milk; oats (check gluten labelling)'),
 recipe('apple-oats','Apple milk oats','breakfast',12,[['oats',50],['milk',200],['apple',120]],['Wash, core and chop the apple; weigh flesh and skin without the core.','Simmer the oats, milk and apple, stirring, until oats are cooked and apple is softened. Add water as needed.','Serve warm.'], 'Milk; oats (check gluten labelling)'),
 recipe('egg-congee','Egg and vegetable rice porridge','breakfast',45,[['rice',60],['egg',100],['spinach',80],['carrot',80]],['Rinse rice. Simmer in about 600 ml water per serving, stirring occasionally, until very soft; add boiling water as needed.','Wash and finely chop carrot and spinach. Add carrot and simmer until tender, then add spinach.','While the rice simmers, place whole eggs in a separate saucepan, cover with water and bring to the boil. Simmer for 10–12 minutes until whites and yolks are fully set. Cool briefly under running water, peel and halve. The listed egg amount excludes shells. Serve over the hot vegetable porridge.'], 'Egg'),
 recipe('tofu-rice','Tofu, broccoli and rice bowl','main',30,[['rice',80],['tofu',180],['broccoli',150],['carrot',80],['oil',8]],['Cook rice with water according to its package.','Wash and chop vegetables, then steam until tender. Prepare tofu according to the package; the stated amount is its steamed edible weight.','Warm the measured oil in a pan, add vegetables and prepared tofu and heat through. Serve with rice.'], 'Soy'),
 recipe('tomato-egg','Tomato and egg with rice','main',25,[['rice',80],['egg',150],['tomato',200],['spinach',80],['oil',8]],['Cook rice following its package. Wash and chop tomatoes and spinach.','Warm oil in a pan. Add tomatoes and cook until softened; add spinach and stir until wilted.','Beat eggs, add to the vegetables and stir until fully set throughout. Serve with rice.'], 'Egg'),
 recipe('mushroom-noodles','Mushroom and tofu noodle bowl','main',25,[['noodles',80],['tofu',180],['mushroom',150],['cabbage',150],['oil',8]],['Cook dried egg noodles according to their package and drain.','Clean and slice mushrooms and cabbage. Cook in measured oil with a splash of water until tender.','Prepare tofu according to the package; weigh the steamed portion, add to the vegetables and heat through. Combine with noodles and serve.'], 'Wheat, egg, soy'),
 recipe('pea-rice','Pea and egg rice bowl','main',25,[['rice',80],['egg',150],['peas',120],['carrot',100],['oil',8]],['Cook rice fresh following package directions. Wash and finely chop the carrot.','Cook carrot and frozen peas thoroughly according to the peas package instructions.','Warm oil in a pan, add beaten eggs and cook until fully set. Add cooked vegetables and freshly cooked rice, mix and serve immediately.'], 'Egg'),
 recipe('cabbage-tofu','Cabbage and tofu soup with rice','main',30,[['rice',80],['tofu',200],['cabbage',200],['mushroom',100],['oil',8]],['Cook rice according to its package. Clean and slice cabbage and mushrooms.','In a saucepan, warm the oil, add vegetables and stir briefly. Add about 300 ml water per serving and simmer until vegetables are tender.','Prepare tofu according to the package; add the weighed steamed portion and simmer until hot throughout. Serve soup with rice.'], 'Soy'),
 recipe('broccoli-noodles','Broccoli and egg noodles','main',25,[['noodles',80],['egg',150],['broccoli',180],['carrot',80],['oil',8]],['Cook noodles according to package instructions. Wash and chop broccoli and carrot; steam until tender.','Warm oil in a pan, add beaten egg and cook until fully set.','Combine the cooked noodles, vegetables and egg. Heat through and serve immediately.'], 'Wheat, egg'),
];
const originalMethods=['Porridge','Porridge','Rice porridge','Vegetable rice bowl','Scrambled eggs','Stir-fried noodles','Fried rice','Vegetable soup','Stir-fried noodles'];
recipes.forEach((r,i)=>{r.version=r.id==='egg-congee'?'2026-09-13.2':'1';r.image=r.id;r.method=originalMethods[i];r.seasons=['spring','summer','autumn','winter'];});
// Keep legacy IDs resolvable for links and saved snapshots, but do not count
// ingredient permutations as new dishes in the public catalogue.
recipes.push(...expanded,...chineseRecipes,...curatedMeals,...gapRecipes,...mealCombinations.map(r=>({...r,legacy:true})));
const chineseIds=['egg-congee','tofu-rice','tomato-egg','mushroom-noodles','pea-rice','cabbage-tofu','broccoli-noodles','steamed-egg-breakfast','tofu-breakfast-scramble','egg-drop-noodle-soup','steamed-tofu-mushrooms'];
const reviewedDishImages={
 'mushroom-noodles':'mushroom-noodles-v2',
 'radish-pork-soup':'radish-pork-soup-v2',
 'mushroom-steamed-chicken':'mushroom-steamed-chicken-v2',
 'steamed-pear':'steamed-pear-v2',
 'mung-bean-soup':'mung-bean-soup-v2',
 'pea-soup-oatcakes':'pea-tofu-soup-v2',
};
recipes.forEach(r=>{r.cuisine ||= chineseIds.includes(r.id)?'chinese':'other';r.category ||= r.kind==='breakfast'?'Breakfast':r.method?.toLowerCase().includes('soup')?'Soups':r.items.some(([k])=>k==='noodles')?'Rice & noodles':'Hot dishes';r.protein ||= r.items.some(([k])=>k==='tofu')?'tofu':r.items.some(([k])=>k==='egg'||k==='noodles')?'egg':'vegetables';});
for(const r of recipes){
 if(r.legacy)continue;
 r.chinese ||= ({'egg-congee':'鸡蛋蔬菜粥','mushroom-noodles':'蘑菇豆腐炒面','pea-rice':'豌豆蛋炒饭','broccoli-noodles':'西兰花鸡蛋面','egg-drop-noodle-soup':'蛋花汤面'})[r.id];
 if(r.id==='tofu-rice')r.method='Tofu stir-fry';
 const revision=revisions[r.id];
 if(revision){r.items=r.items.filter(([k])=>!revision.remove.includes(k));Object.assign(r,{title:revision.title,chinese:revision.chinese,method:revision.method||r.method,steps:revision.steps,visual:revision.visual,version:revision.version||'2026-09-13.4',image:r.id+'-dish'});}
 r.allergens=[r.items.some(([k])=>['egg','noodles'].includes(k))?'Egg':'',r.items.some(([k])=>['flour','noodles','soy-sauce'].includes(k))?'Wheat':'',r.items.some(([k])=>['tofu','soy-sauce'].includes(k))?'Soy':'',r.items.some(([k])=>k==='milk')?'Milk':'',r.items.some(([k])=>k==='sesame')?'Sesame':'',r.items.some(([k])=>k==='fish')?'Fish':'',r.items.some(([k])=>k==='prawns')?'Crustaceans':'',r.items.some(([k])=>k==='oats')?'Oats: check gluten labelling':''].filter(Boolean).join('; ')||'Check ingredient labels';
 // Preparation/cooking splits are only stored when supported by a source.
 if(!r.recipeSource){delete r.prepTime;delete r.cookTime;}
 r.difficulty=r.time>=45||/dumpling|wonton|flatbread|stuffed/i.test(r.method)?'Some practice':'Easy';
 r.preparationReview=reviewedPreparation(r);
 r.equipment=r.preparationReview?.equipment||[];
 r.benefit='The quantities describe this dish only. Choose other dishes separately to suit your meal. Nutrition is calculated from the listed ingredients, not a promised health outcome.';
 r.note ||= 'Original FitRooted home-cooking version. Timings vary with equipment. Not kitchen-tested by FitRooted.';
 if(reviewedDishImages[r.id])r.image=reviewedDishImages[r.id];
}
export const catalogRecipes=recipes.filter(r=>!r.legacy).sort((a,b)=>(a.cuisine==='chinese'?0:1)-(b.cuisine==='chinese'?0:1));
export const initialMenu=[['banana-oats','tofu-rice','tomato-egg'],['egg-congee','mushroom-noodles','pea-rice'],['apple-oats','cabbage-tofu','broccoli-noodles'],['banana-oats','tomato-egg','tofu-rice'],['egg-congee','pea-rice','cabbage-tofu'],['apple-oats','broccoli-noodles','mushroom-noodles'],['banana-oats','tofu-rice','tomato-egg']];
export function nutrition(r){const out={kcal:0,protein:0,carbs:0,fat:0};for(const [key,g] of r.items){const food=ingredients[key];if(!food||!Number.isFinite(g)||g<=0)throw Error('Missing verified ingredient');for(const k of Object.keys(out)){if(!Number.isFinite(food[k]))throw Error('Missing nutrient');out[k]+=food[k]*g/100;}}return out;}
export const ingredientSwaps={broccoli:["broccoli","cabbage"],spinach:["spinach","cabbage"]};
export function recipeWithSwaps(r,swaps={}){for(const [key,value] of Object.entries(swaps)){if(!ingredientSwaps[key]?.includes(value))throw Error("Unknown ingredient substitution");}return {...r,items:r.items.map(([key,g])=>[swaps[key]||key,g])};}
export function shoppingList(menu,servings,swaps={}){if(!Number.isInteger(servings)||servings<1||servings>4)throw Error('Choose 1–4 servings.');const totals={};for(const id of menu.flat()){const r=recipes.find(r=>r.id===id);if(!r)throw Error('Unknown recipe');for(const [key,g] of recipeWithSwaps(r,swaps).items)totals[key]=(totals[key]||0)+g*servings;}return Object.entries(totals).sort((a,b)=>ingredients[a[0]].name.localeCompare(ingredients[b[0]].name));}
