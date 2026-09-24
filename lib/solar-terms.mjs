import {expandedTermExperiences,expandedTermGuides,reviewedEditorialLinks} from './solar-term-expanded-content.mjs';
import {termEditorial} from './solar-term-editorial.mjs';

const hkoCalendarUrl=year=>`https://www.hko.gov.hk/en/gts/astronomy/data/files/24SolarTerms_${year}.xml`;

export const termDisplayTimezones=Object.freeze([
 {id:'Asia/Hong_Kong',label:'Hong Kong (HKT)'},
 {id:'UTC',label:'UTC'},
 {id:'Europe/London',label:'London'},
 {id:'America/New_York',label:'New York'},
 {id:'Australia/Sydney',label:'Sydney'},
]);

/** @typedef {{id:string,order:number,chinese:string,pinyin:string,english:string,sourceName:string,season:'spring'|'summer'|'autumn'|'winter',longitude:number,status:'published'|'draft',sourceIds:string[]}} SolarTerm */
/** @typedef {{termId:string,occurrenceYear:number,sourceDate:string,sourceTime:string,sourceTimezone:string,startsAtUtc:string,precision:'date'|'minute'|'second',sourceUrl:string,verifiedAt:string}} TermOccurrence */
/** @typedef {{termId:string,status:'published'|'draft',version:string,title:string,summary:string,sections:object[],sourceIds:string[]}} TermGuide */
/** @typedef {{id:string,termId:string,status:'published'|'draft',kind:string,provenance:'editorial_activity'|'documented_tradition',steps:string[],sourceIds:string[]}} TermExperience */
/** @typedef {{termId:string,contentType:'recipe'|'course'|'routine',contentId:string,relationship:string,reason:string,status:'published'|'draft',sourceIds?:string[]}} TermContentLink */

export const solarTermSources=Object.freeze([
 {id:'hko-terms',kind:'astronomy',publisher:'Hong Kong Observatory',title:'The 24 Solar Terms',url:'https://www.hko.gov.hk/en/gts/time/24solarterms.htm',reviewedAt:'2026-09-20'},
 {id:'hko-2026',kind:'astronomy',publisher:'Hong Kong Observatory',title:'Date and Time of the 24 Solar Terms in 2026',url:hkoCalendarUrl(2026),reviewedAt:'2026-09-20'},
 {id:'hko-2025',kind:'astronomy',publisher:'Hong Kong Observatory',title:'Date and Time of the 24 Solar Terms in 2025',url:hkoCalendarUrl(2025),reviewedAt:'2026-09-20'},
 {id:'hko-2027',kind:'astronomy',publisher:'Hong Kong Observatory',title:'Date and Time of the 24 Solar Terms in 2027',url:hkoCalendarUrl(2027),reviewedAt:'2026-09-20'},
 {id:'unesco-00647',kind:'cultural_record',publisher:'UNESCO',title:'The Twenty-Four Solar Terms, knowledge in China of time and practices developed through observation of the sun’s annual motion',url:'https://ich.unesco.org/en/RL/the-twenty-four-solar-terms-knowledge-in-china-of-time-and-practices-developed-through-observation-of-the-suns-annual-motion-00647',reviewedAt:'2026-09-20'},
 {id:'nasa-equinox',kind:'astronomy',publisher:'NASA Science',title:'Embracing the Equinox',url:'https://science.nasa.gov/solar-system/skywatching/night-sky-network/embracing-the-equinox/',reviewedAt:'2026-09-20'},
 ...Object.values(termEditorial).map(item=>item.source),
]);

// Cultural order follows UNESCO: Beginning of Spring through Greater Cold.
// `english` is FitRooted's consistent display vocabulary; `sourceName` preserves HKO's wording.
const termSeeds=[
 ['lichun','立春','Lìchūn','Start of Spring','Spring commences','spring',315,'The traditional sequence begins with spring.'],
 ['yushui','雨水','Yǔshuǐ','Rain Water','Spring showers','spring',330,'The name joins rain with the seasonal sequence.'],
 ['jingzhe','惊蛰','Jīngzhé','Awakening of Insects','Insects waken','spring',345,'The name evokes insects stirring after winter.'],
 ['chunfen','春分','Chūnfēn','Spring Equinox','Vernal equinox','spring',0,'An equinox point in the annual solar cycle.'],
 ['qingming','清明','Qīngmíng','Clear and Bright','Bright and clear','spring',15,'The name combines the ideas of clarity and brightness.'],
 ['guyu','谷雨','Gǔyǔ','Grain Rain','Corn rain','spring',30,'The name connects grain and rain.'],
 ['lixia','立夏','Lìxià','Start of Summer','Summer commences','summer',45,'The traditional sequence turns to summer.'],
 ['xiaoman','小满','Xiǎomǎn','Grain Full','Corn forms','summer',60,'The name suggests grain approaching fullness.'],
 ['mangzhong','芒种','Mángzhòng','Grain in Ear','Corn on ear','summer',75,'An agricultural name associated with awned grain.'],
 ['xiazhi','夏至','Xiàzhì','Summer Solstice','Summer solstice','summer',90,'The June solstice point in the annual solar cycle.'],
 ['xiaoshu','小暑','Xiǎoshǔ','Minor Heat','Moderate heat','summer',105,'The name introduces a lesser degree of heat.'],
 ['dashu','大暑','Dàshǔ','Major Heat','Great heat','summer',120,'The name marks a stronger expression of heat.'],
 ['liqiu','立秋','Lìqiū','Start of Autumn','Autumn commences','autumn',135,'The traditional sequence turns to autumn.'],
 ['chushu','处暑','Chǔshǔ','End of Heat','End of heat','autumn',150,'The name marks a transition away from heat.'],
 ['bailu','白露','Báilù','White Dew','White dew','autumn',165,'Dew gives the term its name and visual identity.'],
 ['qiufen','秋分','Qiūfēn','Autumn Equinox','Autumnal equinox','autumn',180,'An equinox point in the annual solar cycle.'],
 ['hanlu','寒露','Hánlù','Cold Dew','Cold dew','autumn',195,'The name combines cold with dew.'],
 ['shuangjiang','霜降','Shuāngjiàng','Frost’s Descent','Frost','autumn',210,'The name evokes the descent of frost, not a local forecast.'],
 ['lidong','立冬','Lìdōng','Start of Winter','Winter commences','winter',225,'The traditional sequence turns to winter.'],
 ['xiaoxue','小雪','Xiǎoxuě','Minor Snow','Light snow','winter',240,'The name uses lighter snow imagery, not a weather guarantee.'],
 ['daxue','大雪','Dàxuě','Major Snow','Heavy snow','winter',255,'The name uses stronger snow imagery, not a weather guarantee.'],
 ['dongzhi','冬至','Dōngzhì','Winter Solstice','Winter solstice','winter',270,'The December solstice point in the annual solar cycle.'],
 ['xiaohan','小寒','Xiǎohán','Minor Cold','Moderate cold','winter',285,'The name introduces a lesser degree of cold.'],
 ['dahan','大寒','Dàhán','Major Cold','Severe cold','winter',300,'The final term leads back to the next Start of Spring.'],
];

export const solarTerms=Object.freeze(termSeeds.map(([id,chinese,pinyin,english,sourceName,season,longitude,meaning],index)=>Object.freeze({
 id,order:index+1,chinese,pinyin,english,title:english,sourceName,season,longitude,meaning,
 status:'published',sourceIds:['hko-terms','unesco-00647'],
})));

const civilOrder=['xiaohan','dahan','lichun','yushui','jingzhe','chunfen','qingming','guyu','lixia','xiaoman','mangzhong','xiazhi','xiaoshu','dashu','liqiu','chushu','bailu','qiufen','hanlu','shuangjiang','lidong','xiaoxue','daxue','dongzhi'];
const annualSeeds={
 2025:[['01-05','10:33'],['01-20','04:00'],['02-03','22:10'],['02-18','18:07'],['03-05','16:07'],['03-20','17:01'],['04-04','20:49'],['04-20','03:56'],['05-05','13:57'],['05-21','02:55'],['06-05','17:57'],['06-21','10:42'],['07-07','04:05'],['07-22','21:29'],['08-07','13:52'],['08-23','04:34'],['09-07','16:52'],['09-23','02:19'],['10-08','08:41'],['10-23','11:51'],['11-07','12:04'],['11-22','09:36'],['12-07','05:05'],['12-21','23:03']],
 2026:[['01-05','16:23'],['01-20','09:45'],['02-04','04:02'],['02-18','23:52'],['03-05','21:59'],['03-20','22:46'],['04-05','02:40'],['04-20','09:39'],['05-05','19:49'],['05-21','08:37'],['06-05','23:48'],['06-21','16:25'],['07-07','09:57'],['07-23','03:13'],['08-07','19:43'],['08-23','10:19'],['09-07','22:41'],['09-23','08:05'],['10-08','14:29'],['10-23','17:38'],['11-07','17:52'],['11-22','15:23'],['12-07','10:53'],['12-22','04:50']],
 2027:[['01-05','22:10'],['01-20','15:30'],['02-04','09:46'],['02-19','05:33'],['03-06','03:40'],['03-21','04:25'],['04-05','08:17'],['04-20','15:18'],['05-06','01:25'],['05-21','14:18'],['06-06','05:26'],['06-21','22:11'],['07-07','15:37'],['07-23','09:05'],['08-08','01:27'],['08-23','16:14'],['09-08','04:28'],['09-23','14:02'],['10-08','20:17'],['10-23','23:33'],['11-07','23:39'],['11-22','21:16'],['12-07','16:38'],['12-22','10:42']],
};
const occurrenceSeeds=Object.entries(annualSeeds).flatMap(([year,items])=>items.map(([monthDay,time],index)=>[civilOrder[index],`${year}-${monthDay}`,time,Number(year)]));

function hongKongToUtc(date,time){
 const [year,month,day]=date.split('-').map(Number),[hour,minute]=time.split(':').map(Number);
 return new Date(Date.UTC(year,month-1,day,hour-8,minute)).toISOString();
}

export const termOccurrences=Object.freeze(occurrenceSeeds.map(([termId,sourceDate,sourceTime,occurrenceYear])=>Object.freeze({
 termId,occurrenceYear,sourceDate,sourceTime,sourceTimezone:'Asia/Hong_Kong',startsAtUtc:hongKongToUtc(sourceDate,sourceTime),precision:'minute',sourceUrl:hkoCalendarUrl(occurrenceYear),verifiedAt:'2026-09-20',
})));

const baseTermGuides=[
 Object.freeze({
  termId:'liqiu',status:'published',version:'2026-09-20.1',updatedAt:'2026-09-20',title:'Start of Autumn · 立秋 · Lìqiū',
  summary:'Lìqiū begins the traditional autumn group at 135° solar longitude. The cultural label remains useful to learn even when your local weather still feels hot or your local season is different.',
  sections:Object.freeze([
   Object.freeze({id:'name',label:'A beginning in the sequence',body:'立秋 joins “begin” with “autumn”. It marks the start of the autumn group in the twenty-four-term cultural order rather than a guarantee of an immediate local temperature change.',sourceIds:['hko-terms']}),
   Object.freeze({id:'astronomy',label:'Position in the annual cycle',body:'Start of Autumn is identified at 135° solar longitude. Its astronomical identity does not depend on local plants, rainfall or temperature.',sourceIds:['hko-terms']}),
   Object.freeze({id:'culture',label:'Culture and local observation',body:'UNESCO describes the solar terms as knowledge and practices developed through long observation of the Sun’s annual motion. This guide uses that broad context and does not assign a nationwide Lìqiū food or custom without a specific source.',sourceIds:['unesco-00647']}),
  ]),regionNote:'A traditional seasonal boundary and your local environment are separate pieces of information.',sourceIds:['hko-terms','hko-2026','unesco-00647'],contentLinkStatus:'Related recipes are labelled as modern editorial inspiration, not as required or traditional term foods.',
 }),
 Object.freeze({
  termId:'chushu',status:'published',version:'2026-09-20.1',updatedAt:'2026-09-20',title:'End of Heat · 处暑 · Chǔshǔ',
  summary:'Chǔshǔ is the term at 150° solar longitude. Its name describes a place in the traditional sequence; it is not a promise that hot conditions have ended where you live.',
  sections:Object.freeze([
   Object.freeze({id:'name',label:'Understanding “End of Heat”',body:'处暑 is displayed as “End of Heat” in FitRooted’s consistent English vocabulary. The wording should be read as a traditional term name, not as a live forecast.',sourceIds:['hko-terms']}),
   Object.freeze({id:'astronomy',label:'The next solar position',body:'The term occurs when the Sun reaches 150° solar longitude, following Start of Autumn and preceding White Dew.',sourceIds:['hko-terms']}),
   Object.freeze({id:'culture',label:'Keep claims within their source',body:'The wider solar-term system connects timekeeping with observation and practices. Local Chǔshǔ customs need their own regional record, so this first guide does not invent a universal celebration or food.',sourceIds:['unesco-00647']}),
  ]),regionNote:'Warm, cool, wet and dry local conditions can all coexist with the same astronomical term.',sourceIds:['hko-terms','hko-2026','unesco-00647'],contentLinkStatus:'Related recipes are labelled as modern editorial inspiration, not as required or traditional term foods.',
 }),
 Object.freeze({
  termId:'bailu',status:'published',version:'2026-09-20.1',updatedAt:'2026-09-20',title:'White Dew · 白露 · Báilù',
  summary:'Báilù is the term at 165° solar longitude. Dew gives the term a memorable image, but the name does not assert that dew must appear in every location.',
  sections:Object.freeze([
   Object.freeze({id:'name',label:'The image in the name',body:'白露 combines “white” and “dew”. FitRooted retains White Dew as the concise English name while separating the traditional image from a local weather claim.',sourceIds:['hko-terms']}),
   Object.freeze({id:'astronomy',label:'Before the September equinox',body:'White Dew is positioned at 165° solar longitude, immediately before Autumn Equinox in the traditional sequence.',sourceIds:['hko-terms']}),
   Object.freeze({id:'culture',label:'Observe without forcing a match',body:'Observation is central to the wider knowledge tradition described by UNESCO. A modern FitRooted observation may record dew, condensation, dryness or no visible moisture; none is treated as a cultural test score.',sourceIds:['unesco-00647']}),
  ]),regionNote:'The term name stays Báilù whether your own surroundings are humid, dry, tropical or in a different local season.',sourceIds:['hko-terms','hko-2026','unesco-00647'],contentLinkStatus:'Related recipes are labelled as modern editorial inspiration, not as required or traditional term foods.',
 }),
 Object.freeze({
  termId:'qiufen',status:'published',version:'2026-09-20.1',updatedAt:'2026-09-20',
  title:'Autumn Equinox · 秋分 · Qiūfēn',
  summary:'Qiūfēn is the term at 180° solar longitude in the traditional Chinese sequence. It can be read as Chinese cultural knowledge wherever you live; it does not assert that your local surroundings are in autumn.',
  sections:Object.freeze([
   Object.freeze({id:'name',label:'Understanding the name',body:'秋分 combines autumn with division or balance. FitRooted uses “Autumn Equinox” as the main English display name and retains “Autumnal equinox” as the Hong Kong Observatory source wording.',sourceIds:['hko-terms']}),
   Object.freeze({id:'astronomy',label:'Astronomical background',body:'At this term the Sun reaches 180° solar longitude. At an equinox the centre of the Sun crosses Earth’s equatorial plane. Day and night are close in length, but are not exactly twelve hours everywhere because latitude, the Sun’s visible disc and atmospheric refraction affect sunrise and sunset.',sourceIds:['hko-terms','nasa-equinox']}),
   Object.freeze({id:'culture',label:'Cultural context',body:'The twenty-four-term knowledge system developed from observations in the Yellow River reaches and was progressively applied more widely in China. This sample does not assign a nationwide food or custom to Qiūfēn without a specific regional source.',sourceIds:['unesco-00647']}),
  ]),
  regionNote:'Traditional Chinese seasonal grouping and local climate are separate. In the Southern Hemisphere, the September equinox is associated with local spring while the Chinese term remains Qiūfēn.',
  sourceIds:['hko-terms','hko-2026','unesco-00647','nasa-equinox'],
  contentLinkStatus:'Related recipes are labelled as modern editorial inspiration, not as required or traditional term foods.',
 }),
 Object.freeze({
  termId:'hanlu',status:'published',version:'2026-09-20.1',updatedAt:'2026-09-20',title:'Cold Dew · 寒露 · Hánlù',
  summary:'Hánlù is the term at 195° solar longitude. “Cold Dew” is a traditional name and visual cue, not a statement that every reader should experience cold or moisture.',
  sections:Object.freeze([
   Object.freeze({id:'name',label:'Cold and dew in one name',body:'寒露 combines “cold” and “dew”. The translation preserves the name while the page avoids turning it into a universal weather report.',sourceIds:['hko-terms']}),
   Object.freeze({id:'astronomy',label:'After the equinox',body:'Cold Dew occurs at 195° solar longitude, after Autumn Equinox and before Frost’s Descent.',sourceIds:['hko-terms']}),
   Object.freeze({id:'culture',label:'Listen to a local place',body:'The solar-term tradition grew through repeated attention to annual change. The accompanying sound observation is a modern FitRooted activity, clearly separated from historical custom.',sourceIds:['unesco-00647']}),
  ]),regionNote:'Your observation can describe warmth, traffic, rain or indoor sound; it does not need to reproduce the name.',sourceIds:['hko-terms','hko-2026','unesco-00647'],contentLinkStatus:'Related recipes are labelled as modern editorial inspiration, not as required or traditional term foods.',
 }),
 Object.freeze({
  termId:'shuangjiang',status:'published',version:'2026-09-20.1',updatedAt:'2026-09-20',title:'Frost’s Descent · 霜降 · Shuāngjiàng',
  summary:'Shuāngjiàng is the term at 210° solar longitude and closes the traditional autumn group. The frost image belongs to the name; it does not predict frost at the reader’s location.',
  sections:Object.freeze([
   Object.freeze({id:'name',label:'A name, not a forecast',body:'霜降 is displayed as “Frost’s Descent”. The apostrophe makes the English relationship readable while the guide states plainly that actual frost varies by place and conditions.',sourceIds:['hko-terms']}),
   Object.freeze({id:'astronomy',label:'The autumn group closes',body:'At 210° solar longitude, Frost’s Descent follows Cold Dew and precedes Start of Winter in the cultural sequence.',sourceIds:['hko-terms']}),
   Object.freeze({id:'culture',label:'Record boundaries carefully',body:'UNESCO’s record supports the broader history of observation and practice. This first guide does not claim a single nationwide frost date, ritual or required dish.',sourceIds:['unesco-00647']}),
  ]),regionNote:'Where frost is impossible or unsafe to look for, compare sheltered and exposed views without claiming a traditional omen.',sourceIds:['hko-terms','hko-2026','unesco-00647'],contentLinkStatus:'Related recipes are labelled as modern editorial inspiration, not as required or traditional term foods.',
 }),
 ...expandedTermGuides.map(guide=>{const term=solarTerms.find(item=>item.id===guide.termId);return Object.freeze({...guide,title:`${term.english} · ${term.chinese} · ${term.pinyin}`});}),
];

export const termGuides=Object.freeze(baseTermGuides.map(guide=>{
 const editorial=termEditorial[guide.termId];
 if(!editorial)return guide;
 const local=Object.freeze({id:'culture',label:'A glimpse of life and custom',body:editorial.readerStory,sourceIds:Object.freeze([editorial.sourceId])});
 const food=Object.freeze({id:'foodway',label:'Food traditions and today’s recipe',body:editorial.foodway,sourceIds:Object.freeze([editorial.sourceId])});
 return Object.freeze({...guide,version:'2026-09-24.1',updatedAt:'2026-09-24',sections:Object.freeze([...guide.sections.filter(section=>section.id!=='culture'),local,food]),sourceIds:Object.freeze([...new Set([...guide.sourceIds,editorial.sourceId])])});
}));

export const termExperiences=Object.freeze([
 Object.freeze({
  id:'liqiu-threshold-note',termId:'liqiu',status:'published',version:'2026-09-20.1',kind:'user_observation',provenance:'editorial_activity',title:'Write a two-column seasonal threshold note',output:'A dated comparison between the traditional term and your actual surroundings.',preparation:Object.freeze(['A notebook or private note','A safe view you already use']),steps:Object.freeze(['Write “Traditional term” and record Start of Autumn with today’s date.','Write “Around me” and record three visible or felt conditions without judging whether they match.','Circle one detail you could check again near the next term.']),indoorAlternative:'Use a window view or describe light, indoor temperature impression and one plant you can see without going outside.',safety:'Do not use the activity to make weather or health predictions.',sourceIds:['hko-terms','unesco-00647'],
 }),
 Object.freeze({
  id:'chushu-observation-window',termId:'chushu',status:'published',version:'2026-09-20.1',kind:'user_observation',provenance:'editorial_activity',title:'Choose one repeatable observation window',output:'A practical time and place for one later comparison.',preparation:Object.freeze(['A clock','A safe indoor or outdoor observation point']),steps:Object.freeze(['Notice which part of the day is practical for a short observation in your current conditions.','Record the time, shade or shelter available and one visible condition.','Choose whether to revisit the same point once before White Dew; this is an observation plan, not a completed record.']),indoorAlternative:'Choose a consistent window, doorway or shared indoor space and record what can be seen or heard there.',safety:'Follow local weather advice and do not remain outdoors in unsuitable heat or other hazardous conditions.',sourceIds:['hko-terms'],
 }),
 Object.freeze({
  id:'bailu-moisture-trace',termId:'bailu',status:'published',version:'2026-09-20.1',kind:'user_observation',provenance:'editorial_activity',title:'Look for one moisture trace—or its absence',output:'One factual note about moisture on a familiar non-food surface.',preparation:Object.freeze(['A safe surface you can view without touching','A private note or camera']),steps:Object.freeze(['At a convenient time, look at a window, railing, leaf or other familiar surface from a safe position.','Record moisture, condensation, dryness or “nothing visible”; all four are valid findings.','Note the time and conditions so a future comparison does not rely on memory alone.']),indoorAlternative:'Observe condensation or dryness on a window from indoors, or compare two dated photographs of the same surface.',safety:'Avoid slippery ground, unknown plants and unsafe ledges. Do not taste or collect moisture.',sourceIds:['hko-terms','unesco-00647'],
 }),
 Object.freeze({
  id:'qiufen-repeat-observation',termId:'qiufen',status:'published',version:'2026-09-20.1',kind:'user_observation',provenance:'editorial_activity',
  title:'Observe one familiar view twice',output:'One dated observation that you can compare with a later visit.',
  preparation:Object.freeze(['A notebook or private note','A familiar, safe view indoors or outdoors']),
  steps:Object.freeze(['Choose one view and note the date, approximate time and visible conditions.','Record two concrete details such as light, cloud, a plant’s appearance or what is absent.','Return at a similar time on another day and describe what changed without forcing it to match a traditional seasonal image.']),
  indoorAlternative:'Use a window view, or compare two dated photographs you took from the same safe position.',
  safety:'Do not look directly at the Sun. Skip outdoor observation when access or local conditions are unsuitable.',
  sourceIds:['nasa-equinox'],
 }),
 Object.freeze({
  id:'hanlu-sound-minute',termId:'hanlu',status:'published',version:'2026-09-20.1',kind:'user_observation',provenance:'editorial_activity',title:'Make a one-minute sound list',output:'A dated list of sounds from one familiar place.',preparation:Object.freeze(['A timer','A notebook or private note']),steps:Object.freeze(['Choose a safe place and stay still for one minute.','List distinct sounds without deciding what the term says you should hear.','Repeat at a similar time on another day and mark one sound that appeared, disappeared or stayed.']),indoorAlternative:'Listen beside a closed or open window, or compare two one-minute indoor sound lists.',safety:'Keep normal awareness of traffic, people and surroundings; do not use headphones outdoors for this activity.',sourceIds:['unesco-00647'],
 }),
 Object.freeze({
  id:'shuangjiang-shelter-contrast',termId:'shuangjiang',status:'published',version:'2026-09-20.1',kind:'user_observation',provenance:'editorial_activity',title:'Compare an exposed and sheltered view',output:'A two-part note showing how nearby conditions can differ.',preparation:Object.freeze(['Two nearby views that are safe to observe','A notebook or private note']),steps:Object.freeze(['Choose one exposed view and one sheltered view; do not enter restricted or slippery areas.','Record one concrete difference such as light, moisture, wind movement or plant appearance.','Write “frost not required” and keep the result as a local comparison rather than a prediction.']),indoorAlternative:'Compare the view through two windows with different exposure, or compare a window view with a sheltered indoor plant.',safety:'Do not seek frost on unsafe ground, roofs, roads or isolated locations.',sourceIds:['hko-terms','unesco-00647'],
 }),
 ...expandedTermExperiences,
]);

// Every link is a reviewed modern browsing suggestion. None is labelled as a
// traditional solar-term food unless a term-specific source is later added.
export const termContentLinks=reviewedEditorialLinks;
export const termContentLinkRules=Object.freeze({
 contentTypes:Object.freeze(['recipe','course','routine']),
 relationships:Object.freeze(['regional_custom','documented_tradition','editorial_inspiration','related_variant','environment_filter']),
 required:Object.freeze(['termId','contentType','contentId','relationship','reason','status']),
});

export function validateTermContentLink(link,targetExists=()=>false){
 if(!link||Object.keys(link).some(key=>![...termContentLinkRules.required,'sourceIds'].includes(key)))return false;
 if(termContentLinkRules.required.some(key=>typeof link[key]!=='string'||!link[key].trim()))return false;
 if(!solarTerms.some(term=>term.id===link.termId)||!termContentLinkRules.contentTypes.includes(link.contentType)||!termContentLinkRules.relationships.includes(link.relationship)||link.status!=='published'||!targetExists(link.contentType,link.contentId))return false;
 if(['regional_custom','documented_tradition'].includes(link.relationship)&&(!Array.isArray(link.sourceIds)||!link.sourceIds.length))return false;
 return true;
}

export function occurrenceCalendar(year){
 const occurrences=termOccurrences.filter(item=>item.occurrenceYear===year).sort((a,b)=>a.startsAtUtc.localeCompare(b.startsAtUtc));
 return occurrences.length===24?{status:'ready',year,occurrences}:{status:'unavailable',year,occurrences:[],reason:'Annual dates have not been fully verified.'};
}

export function formatTermOccurrence(occurrence,timeZone='Asia/Hong_Kong',style='long'){
 if(!occurrence||!termDisplayTimezones.some(option=>option.id===timeZone))return null;
 const instant=new Date(occurrence.startsAtUtc);if(Number.isNaN(instant.valueOf()))return null;
 const options=style==='short'?{day:'numeric',month:'short'}:{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
 return new Intl.DateTimeFormat('en-GB',{...options,timeZone}).format(instant);
}

export function currentAndNextTerm(value=new Date()){
 const instant=value instanceof Date?value:new Date(value);if(Number.isNaN(instant.valueOf()))return {status:'unavailable',reason:'Choose a valid date.'};
 const year=instant.getUTCFullYear(),calendar=occurrenceCalendar(year);if(calendar.status!=='ready')return calendar;
 const occurrences=[...termOccurrences].sort((a,b)=>a.startsAtUtc.localeCompare(b.startsAtUtc));
 const index=occurrences.findLastIndex(item=>new Date(item.startsAtUtc)<=instant);
 if(index<0||index>=occurrences.length-1)return {status:'unavailable',year,reason:'Verified adjacent-year dates are required at this boundary.'};
 const occurrence=occurrences[index],nextOccurrence=occurrences[index+1];
 if(![year-1,year].includes(occurrence.occurrenceYear)||![year,year+1].includes(nextOccurrence.occurrenceYear))return {status:'unavailable',year,reason:'Verified adjacent-year dates are required at this boundary.'};
 return {status:'ready',year,current:{term:solarTerms.find(term=>term.id===occurrence.termId),occurrence},next:{term:solarTerms.find(term=>term.id===nextOccurrence.termId),occurrence:nextOccurrence}};
}

export const guideForTerm=id=>termGuides.find(guide=>guide.termId===id&&guide.status==='published')||null;
export const experiencesForTerm=id=>termExperiences.filter(experience=>experience.termId===id&&experience.status==='published');
export const linksForTerm=(id,targetExists)=>termContentLinks.filter(link=>link.termId===id&&validateTermContentLink(link,targetExists));
