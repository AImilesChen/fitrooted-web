import {catalogRecipes,ingredients} from './wellness-meals.mjs';
export function recipeContext(question,history=[],slug){
 if(slug!=='wellness-meal-prep')return [];
 const current=question.toLowerCase(),previous=history.slice(-2).map(h=>h.question||'').join(' ').toLowerCase();
 const matches=body=>catalogRecipes.filter(r=>body.includes(r.id)||body.includes(r.title.toLowerCase()));
 const selected=[...new Map([...matches(current),...matches(previous)].map(r=>[r.id,r])).values()].slice(0,3);
 return selected.map(r=>({id:r.id,title:r.title,url:'/knowledge/chinese-wellness/recipes/'+r.id,kind:r.kind,minutes:r.preparationReview?.timeStatus==='needs-timing'?null:r.time,timeStatus:r.preparationReview?.timeStatus||'unverified',timeNote:r.preparationReview?.timeNote,ingredients:r.items.map(([k,g])=>({name:ingredients[k].name,grams:g})),steps:r.steps,foodSafety:r.items.some(([k])=>['chicken','pork','beef','fish','prawns'].includes(k))?'Use a clean food thermometer: centre 70°C for 2 minutes. Keep raw meat and seafood separate. Source: UK FSA Cooking your food.':'Follow package storage and cooking instructions.',allergens:r.allergens,provenance:r.recipeSource?'Water-only adaptation of '+r.recipeSource.title+' ('+r.recipeSource.url+'); '+r.recipeSource.adaptation+' Not kitchen-tested by FitRooted.':'Original FitRooted cooking instructions; not kitchen-tested. Describes this recipe only, not scientific or medicinal evidence.'}));
}
