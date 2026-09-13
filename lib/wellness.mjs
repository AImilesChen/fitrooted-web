export const wellnessVersion='2026-09-13';
export const wellnessGoals={movement:'Gentle movement',meals:'Everyday meals',routine:'Daily routines',culture:'Seasons & culture'};
export const barriers={start:'Not sure where to begin',forget:'I tend to forget',time:'Hard to find time',complex:'Advice feels complicated'};
const action=(id,goal,type,title,slug,steps,easier)=>({id,goal,type,title,slug,steps,easier,version:wellnessVersion});
export const wellnessActions=[
 action('movement-break','movement','movement','Make room for a familiar movement break','wellness-short-break',['Choose a familiar activity and a clear place to finish.','Try it during a small gap that already exists in your day.','Finish without rushing; record only what you actually did.'],'Choose the time and place first; preparation is not exercise.'),
 action('class-check','movement','reading','Check a beginner class before booking','wellness-class-check',['Read the class description and intended experience level.','Check the teacher, location, introductory format and available time.','Write down one question to ask before deciding.'],'Read only the course introduction today.'),
 action('meal-map','meals','meal_prep','Plan one Chinese-style meal','wellness-meal-building',['Choose a staple, a protein food and vegetables you can buy.','Open the recipe collection and check ingredients and preparation time.','Write a shopping list for one meal before extending the week.'],'Choose one recipe to read; you do not have to cook today.'),
 action('prep-list','meals','meal_prep','Prepare a short shopping list','wellness-meal-prep',['Check what you already have.','Select one recipe and the number of servings.','List missing ingredients and choose a realistic cooking time.'],'List just the ingredients for your next meal.'),
 action('evening-cue','routine','routine','Give your evening a simple ending','wellness-evening-routine',['Choose a regular point when you can start winding down.','Put tomorrow’s essentials in one place, then choose a quiet activity.','Review whether this sequence was convenient; change the timing if needed.'],'Prepare one item for tomorrow, then stop.'),
 action('desk-cue','routine','routine','Set a practical movement reminder','wellness-desk-prompts',['Choose an existing transition, such as finishing a work task.','Use it as a reminder to consider a familiar movement break.','Record whether the reminder was convenient, separately from exercise minutes.'],'Write one reminder where you will see it.'),
 action('culture-read','culture','reading','Understand a practice before trying it','wellness-baduanjin',['Read the short explanation of Baduanjin and tai chi.','Separate the cultural description from any claimed health effect.','Check the source and decide what you would like to learn next.'],'Read the quick answer only.'),
 action('season-check','culture','reading','Match seasonal ideas to your surroundings','wellness-baduanjin',['Open the seasonal collection and choose your actual surroundings.','Pick an indoor or outdoor planning idea that fits today.','Save one task, or skip it if the theme does not fit.'],'Read one seasonal card without adding a task.'),
];
export function matchWellness(input,availableSlugs){
 if(!Object.hasOwn(wellnessGoals,input.goal)||![5,10,20].includes(Number(input.minutes))||!Object.hasOwn(barriers,input.barrier))return [];
 return wellnessActions.filter(a=>a.goal===input.goal&&(!availableSlugs||availableSlugs.includes(a.slug))).sort((a,b)=>{
  const preferred=input.goal==='movement'&&input.experience==='new'?'reading':input.barrier==='complex'||input.barrier==='start'?'reading':input.goal==='meals'?'meal_prep':input.goal==='movement'?'movement':'routine';
  return Number(b.type===preferred)-Number(a.type===preferred);
 }).map(a=>({...a,minutes:Number(input.minutes),steps:input.goal==='movement'&&input.scene?[`Choose a practical space ${input.scene==='desk'?'at work':input.scene==='outside'?'outdoors after checking local conditions':'at home'}. ${a.steps[0]}`,...a.steps.slice(1)]:a.steps,reason:`You chose ${wellnessGoals[input.goal].toLowerCase()}, ${input.minutes} minutes and “${barriers[input.barrier]}”.${input.goal==='meals'&&input.mealStyle?` You prefer ${input.mealStyle==='soup'?'soup or porridge':'a rice or noodle bowl'} and ${input.availability==='pantry'?'cupboard or frozen ingredients':'local supermarket ingredients'}. ${input.cookTime==='10'?'Use this slot to plan; the recipes need more cooking time.':'Check recipe cooking time before choosing.'}`:''}${input.goal==='culture'&&input.season?` Your selected surroundings: ${input.season==='other'?'tropical, other or unsure':input.season}. Open that theme in the seasonal collection.`:''}`,cue:input.barrier==='forget'?'Link this to an existing daily transition.':input.barrier==='time'?'Choose a gap that already exists; use the smaller version if needed.':input.barrier==='complex'?'Start with the simpler version below.':'Read the steps before deciding.'}));
}
export function validateWellnessSchedule(d){
 const a=wellnessActions.find(a=>a.id===d.action_id);
 const validDate=typeof d.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&Number.isFinite(Date.parse(d.date))&&new Date(d.date).toISOString().slice(0,10)===d.date;
 if(!a||!validDate||![5,10,20].includes(d.minutes)||!['morning','midday','evening'].includes(d.slot)||!['once','weekly'].includes(d.frequency)||d.confirm!==true)throw new Error('Review an action, valid date, time and frequency before saving.');
 return a;
}
export function wellnessWeek(rows,start){
 const end=new Date(Date.parse(start)+7*86400000).toISOString().slice(0,10);
 const selected=rows.filter(r=>r.date>=start&&r.date<end);
 return {total:selected.length,completed:selected.filter(r=>r.status==='done').length,skipped:selected.filter(r=>r.status==='skipped').length,planned:selected.filter(r=>r.status==='planned').length};
}
