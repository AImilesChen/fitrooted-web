const batch=value=>Object.freeze({...value,slugs:Object.freeze(value.slugs)});

export const knowledgeValueBatches=Object.freeze([
 batch({id:'beginner-time',label:'STARTING & SHORT ON TIME',title:'Begin with the time and experience you have',description:'Choose a first activity, fit it into a small window and learn how to describe the effort without chasing an arbitrary target.',slugs:['getting-started','short-workouts','two-days-a-week','home-equipment','walking-start','measure-effort','desk-movement-breaks','wellness-short-break','wellness-desk-prompts']}),
 batch({id:'consistency-restart',label:'CONSISTENCY & REAL LIFE',title:'Keep going, restart and adapt busy weeks',description:'Find the exact obstacle, reduce the plan without abandoning it and use support or a different format when that helps.',slugs:['staying-consistent','restart-after-break','busy-week','exercise-buddy','choose-enjoyable-exercise','track-without-weight','wellness-evening-routine']}),
 batch({id:'training-structure',label:'TRAINING STRUCTURE',title:'Understand strength, cardio, preparation and progression',description:'Keep activity roles clear, make one progression decision at a time and use warm-up, cool-down and flexibility for the jobs they actually perform.',slugs:['strength-and-cardio','progress-gradually','warm-up-cool-down','stretching-role','realistic-fat-loss']}),
 batch({id:'food-decisions',label:'EVERYDAY FOOD DECISIONS',title:'Use labels and familiar meals without starting a new diet',description:'Compare like with like, improve one meal at a time and plan Chinese-style meals and leftovers with practical food-safety boundaries.',slugs:['balanced-meals','food-labels','wellness-meal-building','wellness-soups-rice','wellness-meal-prep']}),
 batch({id:'chinese-wellness',label:'TAI CHI, QIGONG & DAILY WELLNESS',title:'Choose and use a practice with clear expectations',description:'Understand the names, inspect real beginner teaching and decide how tai chi, qigong or Baduanjin fits beside the rest of the week.',slugs:['beginner-tai-chi','qigong-basics','wellness-class-check','wellness-in-routine','wellness-baduanjin']}),
]);

const valueRank=new Map(knowledgeValueBatches.flatMap((group,groupIndex)=>group.slugs.map((slug,itemIndex)=>[slug,groupIndex*100+itemIndex])));

export function knowledgeValueRank(slug){return valueRank.get(slug)??Number.MAX_SAFE_INTEGER;}
export function sortKnowledgeByValue(items){return [...items].sort((a,b)=>knowledgeValueRank(a.slug)-knowledgeValueRank(b.slug)||a.title.localeCompare(b.title));}
