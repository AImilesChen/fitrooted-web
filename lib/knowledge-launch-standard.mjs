const text=value=>typeof value==='string'?value.trim():'';
const list=value=>Array.isArray(value)?value:[];
const sendsReaderAway=value=>/(?:read|visit|open|go to|see|check)\s+(?:the\s+)?(?:NHS|CDC|HHS|external (?:site|website)|original source|source website)/i.test(value);

export const knowledgeLaunchQuestions=Object.freeze([
 Object.freeze({id:'complete_answer',question:'Can the user get the complete answer without opening an external website?'}),
 Object.freeze({id:'today_action',question:'After reading, does the user know exactly what to do today?'}),
 Object.freeze({id:'difficulty_adjustment',question:'If execution becomes difficult, does the article explain how to adjust?'}),
]);

export function assessKnowledgeLaunchStandard(article,guide){
 const coreAnswer=[article?.quick,...list(article?.steps),article?.example,guide?.intro,...list(guide?.today?.steps),...list(guide?.options).flatMap(option=>[option?.title,option?.detail]),guide?.caseText].map(text).filter(Boolean).join(' ');
 const completeAnswer=text(article?.quick).length>=140&&list(article?.steps).length>=4&&list(article?.sections).length>=3&&list(article?.sections).every(section=>text(section?.title)&&text(section?.text))&&text(article?.example).length>=150&&text(guide?.intro)&&list(guide?.options).length>=3&&text(guide?.caseText).length>=120&&!sendsReaderAway(coreAnswer);
 const todaySteps=list(guide?.today?.steps),doneItems=list(guide?.done?.items);
 const todayAction=Boolean(text(guide?.today?.title)&&todaySteps.length>=4&&todaySteps.every(step=>text(step).length>=20)&&text(guide?.done?.title)&&doneItems.length>=3&&doneItems.every(item=>text(item).length>=12));
 const adjustments=list(guide?.adjustments);
 const difficultyAdjustment=adjustments.length>=4&&adjustments.every(item=>text(item?.when).length>=8&&text(item?.action).length>=20);
 const results=Object.freeze({complete_answer:Boolean(completeAnswer),today_action:todayAction,difficulty_adjustment:difficultyAdjustment});
 return Object.freeze({
  slug:article?.slug||'',results,
  issues:Object.freeze(knowledgeLaunchQuestions.filter(item=>!results[item.id]).map(item=>'LAUNCH_STANDARD_'+item.id.toUpperCase()))
 });
}
