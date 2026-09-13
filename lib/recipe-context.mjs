import {catalogRecipes,ingredients} from './wellness-meals.mjs';
export function recipeContext(question,history=[],slug){
 if(slug!=='wellness-meal-prep')return [];
 const current=question.toLowerCase(),previous=history.slice(-2).map(h=>h.question||'').join(' ').toLowerCase();
 const matches=body=>catalogRecipes.filter(r=>body.includes(r.id)||body.includes(r.title.toLowerCase()));
 const selected=[...new Map([...matches(current),...matches(previous)].map(r=>[r.id,r])).values()].slice(0,3);
 return selected.map(r=>({id:r.id,title:r.title,url:'/knowledge/chinese-wellness/recipes/'+r.id,kind:r.kind,minutes:r.time,ingredients:r.items.map(([k,g])=>({name:ingredients[k].name,grams:g})),steps:r.steps,allergens:r.allergens,provenance:'Original FitRooted cooking instructions; not kitchen-tested. Describes this recipe only, not scientific or medicinal evidence.'}));
}
