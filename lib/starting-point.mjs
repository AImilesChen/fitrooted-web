import {publicationIssues} from './content-gate.mjs';

export const startingOptions = {
  audience: [['adult','I am 18–64'],['outside','I am outside this age range']],
  goal: [['start','Start exercising'],['fat-loss','Build activity habits for fat loss'],['strength','Build strength'],['restart','Return after a routine break']],
  barrier: [['unsure','I do not know what to do'],['consistency','I find it hard to keep going'],['time','My schedule is busy'],['equipment','I have little or no equipment']],
  time: [['5','About 5 minutes'],['15','About 10–20 minutes'],['30','30 minutes or more'],['variable','It varies from day to day']],
  experience: [['new','I am a complete beginner'],['some','I have tried a few activities'],['returning','I have exercised before but stopped']],
  place: [['home','At home'],['outdoors','Outdoors'],['gym','At a gym']],
  equipment: [['none','No equipment'],['bands','Resistance bands'],['weights','Dumbbells or other weights'],['gym','Gym equipment']],
  anchor: [['morning','After my morning routine'],['lunch','After lunch'],['home','After arriving home'],['none','I do not have a reliable moment yet']],
};
export const startingLabel=(key,value)=>startingOptions[key]?.find(([id])=>id===value)?.[1]||'';
export function validateStartingPoint(input) {
  const values=input&&typeof input==='object'?input:{};
  const fields=['audience','goal','barrier','time','experience','place','equipment'];
  if(values.barrier==='consistency') fields.push('anchor');
  return Object.fromEntries(fields.filter(key=>!startingOptions[key].some(([id])=>id===values[key])).map(key=>[key,'Please choose an option.']));
}
export function recommendStartingPoint(input, {nodes=[],sources=[],now=new Date()}={}) {
  const errors=validateStartingPoint(input);
  if(Object.keys(errors).length) return {status:'incomplete',errors};
  if(input.audience!=='adult') return {status:'unsupported',message:'Our current starting answers cover adults aged 18–64. We do not have a checked starting path for your age range yet.'};
  const candidates=[];
  const add=(slug,reason)=>{if(!candidates.some(item=>item.slug===slug)) candidates.push({slug,reason});};
  if(input.barrier==='consistency') add('staying-consistent','You selected difficulty keeping going. Try adjusting the starting action and the daily cue, then review what happened.');
  if(input.goal==='restart'||input.experience==='returning') add('restart-after-break','You said you are returning after a break in your routine.');
  if(input.place==='outdoors') add('strength-and-cardio','You prefer outdoors. This answer explains walking and other aerobic activity alongside strength work.');
  if(input.experience==='new') add('getting-started','You selected beginner: start by learning rather than copying an advanced routine.');
  if(input.barrier==='time') add('two-days-a-week','You selected a busy schedule. This answer explains the roles of strength sessions and shorter aerobic opportunities; two days is an example, not an assumed availability.');
  if(input.goal==='fat-loss') add('strength-and-cardio','You selected activity habits for fat loss. This explains strength and cardio together; it does not prescribe a diet or predict weight change.');
  if(input.place==='home'||input.barrier==='equipment') add('home-equipment','You selected home exercise or an equipment barrier. Check a movement’s setup before buying anything.');
  add('getting-started','A small learning session is a practical starting point for understanding movements.');
  add('strength-and-cardio','See how aerobic activity and strength fit together over time.');
  const answers=candidates.flatMap(candidate=>{
    const node=nodes.find(item=>item.slug===candidate.slug);
    return node&&!publicationIssues(node,sources,now).length?[{...candidate,title:node.title,href:'/answers/'+node.slug,sourceHref:'/answers/'+node.slug+'#sources'}]:[];
  }).slice(0,3);
  if(!answers.length) return {status:'unsupported',message:'The checked sources for this path are unavailable. Please browse the knowledge library again later.'};
  const minutes=input.time==='5'?'five minutes':input.time==='15'?'10–20 minutes':input.time==='30'?'part of your available time':'a short window that fits today';
  const action=input.barrier==='consistency'?'After an everyday cue, put on your walking shoes and take a few comfortable steps in a clear space. Count showing up as a start, then acknowledge it with “I started.” This is a FitRooted example you can adjust.':input.place==='gym'?'Use your next gym visit to ask about an induction and learn the setup of one unfamiliar movement.':input.place==='outdoors'?'Choose a familiar, accessible walking route and a short opportunity to try it.':'Clear a small walking space at home, put on suitable shoes and try a brief, comfortable walk. For strength work, use the beginner answer below to view a movement demonstration before attempting it.';
  const equipment=input.equipment==='none'?'Start by checking body-weight or walking options; you do not need to buy a full kit.':input.equipment==='gym'?'Use the equipment instructions or an induction instead of guessing a machine’s setup.':`For your ${input.equipment==='bands'?'bands':'weights'}, choose instruction for that equipment and follow its setup directions.`;
  return {
    status:'ready',answers,
    summary:['goal','barrier','time','experience','place','equipment'].map(key=>({key,label:startingLabel(key,input[key])})),
    action, timeNote:`Set aside ${minutes} for this first learning step. This is an appointment to begin, not a complete workout target.`,
    equipment,
    fallback:'If today gets crowded, just open the instructions and choose your next opportunity. Preparing to start is useful, but it does not count as a completed workout.',
    anchor:input.barrier==='consistency'?(input.anchor==='none'?'Choose one ordinary daily event that happens reliably, and try using it as a reminder. If it does not work, choose a different moment.':`Try putting a reminder ${startingLabel('anchor',input.anchor).toLowerCase()}. Treat this as an experiment you can change.`):null,
    next:'After trying it, ask yourself: did the timing, setup or movement get in the way? Change one thing for your next attempt.',
    limits:input.goal==='fat-loss'?'This first path covers starting activity. It does not yet provide a checked food plan or a weight-loss forecast.':'This is a general learning suggestion, not a complete individual training programme.',
  };
}
