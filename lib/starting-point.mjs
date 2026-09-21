import {publicationIssues} from './content-gate.mjs';

export const startingOptions = {
  goal: [
    ['fat-loss','Understand fat loss','Learn what actually matters for fat loss.'],
    ['start','Start exercising','Find a manageable way to begin.'],
    ['strength','Build strength','Learn how to structure strength training.'],
    ['restart','Get back into a routine','Restart after time away.'],
    ['unsure','I’m not sure yet','Help me decide what to learn first.'],
  ],
  time: [
    ['under-15','Less than 15 minutes','Choose a short window that feels realistic.'],
    ['15-30','15–30 minutes','Use a manageable block of time.'],
    ['30-60','30–60 minutes','Start with one clear learning or activity window.'],
    ['variable','It varies','Find an answer that still works when your week changes.'],
  ],
  setting: [
    ['home-none','Home · no equipment','Use familiar space without buying a kit.'],
    ['home-some','Home · some equipment','Use equipment you already have and can set up safely.'],
    ['gym','Gym','Learn what to check before using unfamiliar equipment.'],
    ['outdoors','Walking / outdoors','Begin with an accessible outdoor option.'],
    ['unsure','Not sure','Start with knowledge that does not assume a setting.'],
  ],
  barrier: [
    ['unsure','I don’t know what to do','Start with one clear, checked answer.'],
    ['time','I don’t have much time','Find what matters when time is limited.'],
    ['consistency','I struggle to stay consistent','Learn how to make the starting action easier to repeat.'],
    ['gym-confidence','I’m not confident in the gym','Understand setup before trying unfamiliar equipment.'],
    ['returning','I’m coming back after a break','Restart without trying to make up missed sessions.'],
    ['none','Nothing specific — I just want a starting point','Use a broad beginner answer to choose a direction.'],
  ],
  audience: [
    ['adult','I’m 18–64','FitRooted’s general starting content is written mainly for adults 18–64.'],
    ['outside','I’m outside this range','You can still browse the general knowledge library.'],
  ],
};

export const startingLabel=(key,value)=>startingOptions[key]?.find(([id])=>id===value)?.[1]||'';
export const STARTING_DRAFT_KEY='fitrooted:starting-draft-v1';

export function readStartingDraft(storage){
  try{
    const draft=JSON.parse(storage.getItem(STARTING_DRAFT_KEY)||'null');
    if(!draft||![1,2].includes(draft.version)||!draft.values||typeof draft.values!=='object')return null;
    const values=Object.fromEntries(Object.entries(draft.values).filter(([key,value])=>startingOptions[key]?.some(([id])=>id===value)));
    const step=Number.isInteger(draft.step)?Math.max(0,Math.min(2,draft.step)):0;
    const complete=!Object.keys(validateStartingPoint(values)).length;
    return {values,step,showResult:draft.version===2&&draft.showResult===true&&complete&&values.audience==='adult'};
  }catch{return null;}
}

export function writeStartingDraft(storage,{values,step,showResult=false}){
  try{storage.setItem(STARTING_DRAFT_KEY,JSON.stringify({version:2,values,step:Math.max(0,Math.min(2,step)),showResult:showResult===true}));return true;}catch{return false;}
}

export const startingAnswerProfiles = [
  {slug:'realistic-fat-loss',goals:['fat-loss'],barriers:['unsure','none','consistency'],settings:['home-none','home-some','gym','outdoors','unsure'],times:['under-15','15-30','30-60','variable'],experience:['beginner','general']},
  {slug:'restart-after-break',goals:['restart'],barriers:['returning','unsure','consistency','none'],settings:['home-none','home-some','gym','outdoors','unsure'],times:['under-15','15-30','30-60','variable'],experience:['returning']},
  {slug:'short-workouts',goals:['start','restart','unsure'],barriers:['time'],settings:['home-none','home-some','gym','outdoors','unsure'],times:['under-15'],experience:['beginner','returning','general']},
  {slug:'two-days-a-week',goals:['start','strength','restart'],barriers:['time'],settings:['home-some','gym','unsure'],times:['15-30','30-60','variable'],experience:['beginner','returning','general']},
  {slug:'walking-start',goals:['start','fat-loss','unsure'],barriers:['unsure','time','none'],settings:['outdoors'],times:['under-15','15-30','30-60','variable'],experience:['beginner','returning','general']},
  {slug:'home-equipment',goals:['start','strength','unsure'],barriers:['unsure','gym-confidence','none'],settings:['home-none','home-some'],times:['under-15','15-30','30-60','variable'],experience:['beginner','general']},
  {slug:'staying-consistent',goals:['start','restart','unsure'],barriers:['consistency'],settings:['home-none','home-some','gym','outdoors','unsure'],times:['under-15','15-30','30-60','variable'],experience:['beginner','returning','general']},
  {slug:'busy-week',goals:['start','restart','unsure'],barriers:['time','consistency'],settings:['home-none','home-some','gym','outdoors','unsure'],times:['variable'],experience:['beginner','returning','general']},
  {slug:'getting-started',goals:['start','strength','unsure'],barriers:['unsure','gym-confidence','none'],settings:['home-none','home-some','gym','unsure'],times:['under-15','15-30','30-60','variable'],experience:['beginner','general']},
  {slug:'strength-and-cardio',goals:['fat-loss','strength'],barriers:['unsure','none'],settings:['gym','outdoors','unsure'],times:['15-30','30-60','variable'],experience:['beginner','general']},
  {slug:'choose-enjoyable-exercise',goals:['start','restart','unsure'],barriers:['consistency','none'],settings:['home-none','home-some','gym','outdoors','unsure'],times:['under-15','15-30','30-60','variable'],experience:['beginner','returning','general']},
];

export function validateStartingPoint(input) {
  const values=input&&typeof input==='object'?input:{};
  const fields=['goal','time','setting','barrier','audience'];
  return Object.fromEntries(fields.filter(key=>!startingOptions[key].some(([id])=>id===values[key])).map(key=>[key,'Please choose an option.']));
}

const experienceFor=input=>input.goal==='restart'||input.barrier==='returning'?'returning':input.goal==='start'||input.goal==='unsure'||input.barrier==='unsure'||input.barrier==='none'?'beginner':'general';
const topicLabels={'fat-loss':'Fat loss','strength-training':'Strength training',recovery:'Habits & recovery',nutrition:'Nutrition'};
const sourceCount=node=>new Set((node.claims||[]).map(claim=>claim.source_id).filter(Boolean)).size;

export function scoreStartingAnswers(input, {nodes=[],sources=[],now=new Date()}={}) {
  const experience=experienceFor(input);
  const available=new Map(nodes.filter(node=>!publicationIssues(node,sources,now).length).map(node=>[node.slug,node]));
  return startingAnswerProfiles.flatMap((profile,priority)=>{
    const node=available.get(profile.slug);
    if(!node)return [];
    const matches={goal:profile.goals.includes(input.goal),barrier:profile.barriers.includes(input.barrier),setting:profile.settings.includes(input.setting),time:profile.times.includes(input.time),experience:profile.experience.includes(experience)};
    const score=(matches.goal?4:0)+(matches.barrier?3:0)+(matches.setting?2:0)+(matches.time?1:0)+(matches.experience?1:0);
    return [{slug:node.slug,title:node.title,description:node.description,topic:node.topic,topicLabel:topicLabels[node.topic]||'Fitness',readingMinutes:node.reading_minutes,sourceCount:sourceCount(node),nextStep:node.next,href:'/answers/'+node.slug,sourceHref:'/answers/'+node.slug+'#sources',score,matches,priority}];
  }).sort((a,b)=>b.score-a.score||a.priority-b.priority||a.slug.localeCompare(b.slug));
}

export function recommendStartingPoint(input, deps={}) {
  const errors=validateStartingPoint(input);
  if(Object.keys(errors).length) return {status:'incomplete',errors};
  if(input.audience!=='adult') return {status:'unsupported',message:'Some FitRooted starting answers are written for adults 18–64, so this tool cannot make the same starting-point match. You can still browse the general knowledge library.',browseHref:'/knowledge'};
  const ranked=scoreStartingAnswers(input,deps);
  if(!ranked.length) return {status:'unsupported',message:'The checked sources for this path are unavailable. Please browse the knowledge library again later.',browseHref:'/knowledge'};
  const primary=ranked[0];
  const explanation=['goal','time','setting','barrier'].map(key=>({key,label:startingLabel(key,input[key]),matched:primary.matches[key]}));
  return {
    status:'ready',
    primary,
    related:ranked.slice(1,4),
    summary:explanation.map(({key,label})=>({key,label})),
    explanation,
    method:'Matches are ranked from published FitRooted answers using goal, barrier, setting, time and beginner fit. Withdrawn or incomplete sources are excluded before ranking.',
    limits:input.goal==='fat-loss'?'This starting path explains activity and general knowledge. It does not provide a weight-loss forecast.':'This is a general learning suggestion, not a complete individual training programme.',
  };
}
