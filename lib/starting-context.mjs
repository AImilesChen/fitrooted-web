import {startingOptions,startingLabel,validateStartingPoint} from './starting-point.mjs';
export const CONTEXT_KEY='fitrooted-starting-context';
export function contextQuestion(values,recommendation){
 if(Object.keys(validateStartingPoint(values)).length||values.audience!=='adult')return '';
 const choices=Object.keys(startingOptions).filter(k=>k!=='audience'&&startingOptions[k].some(([id])=>id===values[k])).map(k=>startingLabel(k,values[k]));
 const title=typeof recommendation?.title==='string'&&recommendation.title.trim()?`FitRooted recommended “${recommendation.title.trim()}”. `:'';
 return `${title}Help me understand why it fits these general choices: ${choices.join('; ')}. Use the checked answer and its sources, then explain one practical next step.`;
}
export function readStartingContext(storage,now=Date.now()){
 try{const item=JSON.parse(storage.getItem(CONTEXT_KEY)||'null');if(!item||!Number.isFinite(item.expires)||item.expires<now||item.expires>now+3600000||typeof item.question!=='string'||!item.question.trim()||item.question.length>1200||typeof item.slug!=='string'||(item.slug!==''&&!/^[a-z0-9-]{1,80}$/.test(item.slug))){storage.removeItem(CONTEXT_KEY);return null;}return item;}catch{return null;}
}
export function keepStartingContext(storage,question,slug){try{storage.setItem(CONTEXT_KEY,JSON.stringify({question,slug,expires:Date.now()+3600000}));return true;}catch{return false;}}
