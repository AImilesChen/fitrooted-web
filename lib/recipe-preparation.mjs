import review from './recipe-preparation-review.json' with {type:'json'};
export const preparationReviewVersion='2026-09-19.1';
export function reviewedPreparation(recipe){
 const entry=review[recipe.id];
 if(!entry)return null;
 const equipment=[...entry.equipment];
 if(recipe.items.some(([id])=>id==='tofu'))equipment.push('Equipment required by the tofu package preparation instructions');
 if(recipe.items.some(([id])=>['chicken','beef','pork','fish','prawns'].includes(id)))equipment.push('Separate raw-meat board','Food thermometer');
 return {...entry,equipment,version:preparationReviewVersion,kitchenTested:false,basis:'Resolved recipe steps reviewed for equipment and timing dependencies; no kitchen timing trial.'};
}
export function fitsTime(recipe,maxTime=10000){
 if(maxTime>=10000)return true;
 return recipe.preparationReview?.timeStatus!=='needs-timing'&&Number.isFinite(recipe.time)&&recipe.time<=maxTime;
}
export function matchesTechnique(recipe,technique){
 return technique==='all'||Boolean(recipe.preparationReview?.scenes.includes(technique));
}
export function recipeTimeLabel(recipe){
 return recipe.preparationReview?.timeStatus==='needs-timing'?'Timing under review':`${recipe.time} min estimate`;
}
