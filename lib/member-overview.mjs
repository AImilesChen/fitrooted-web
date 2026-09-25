const list=value=>Array.isArray(value)?value:[];
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
const compact=(value,max=110)=>{const text=String(value||'').trim();return text.length<=max?text:text.slice(0,max-1).trimEnd()+'…';};

function normalizeTimeZone(value,now){try{new Intl.DateTimeFormat('en',{timeZone:value}).format(now);return value;}catch{return 'UTC';}}
function calendarParts(now,timeZone){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const value=Object.fromEntries(parts.map(part=>[part.type,part.value]));
 return {year:Number(value.year),month:Number(value.month),day:Number(value.day)};
}

function isoDay(date){return date.toISOString().slice(0,10);}
function weekState(now,timeZone){
 const parts=calendarParts(now,timeZone),current=new Date(Date.UTC(parts.year,parts.month-1,parts.day));
 const weekday=current.getUTCDay()||7,start=new Date(current);start.setUTCDate(current.getUTCDate()-weekday+1);
 const end=new Date(start);end.setUTCDate(start.getUTCDate()+6);
 return {from:isoDay(start),to:isoDay(end),weekday};
}

function newest(items,field){return [...items].sort((a,b)=>Date.parse(b?.[field]||0)-Date.parse(a?.[field]||0))[0]||null;}
function articleHref(item){return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item?.slug||'')?`/answers/${item.slug}`:'/knowledge';}

export function buildMemberOverview(data,{now=new Date(),timeZone='UTC'}={}){
 timeZone=normalizeTimeZone(timeZone,now);
 const plans=list(data?.plans),logs=list(data?.logs),chats=list(data?.chats),saved=list(data?.saved_knowledge).filter(item=>item?.content_status!=='unavailable');
 const kits=list(data?.purchased_products),recent=list(data?.knowledge_system?.recent),paths=list(data?.knowledge_system?.paths);
 const currentPlan=plans[0]||null,latestChat=newest(chats,'created_at'),latestSaved=newest(saved,'updated_at');
 const week=weekState(now,timeZone),weekLogs=logs.filter(item=>validDate(item?.date)&&item.date>=week.from&&item.date<=week.to);
 const planDays=list(currentPlan?.days),template=list(data?.planning_templates).find(item=>item.id===currentPlan?.template_id);
 const canReview=week.weekday>=5&&weekLogs.length>0;
 let nextStep;
 if(canReview)nextStep={kind:'review',eyebrow:'YOUR NEXT STEP',title:'Review what happened this week',detail:`You planned ${planDays.length} available ${planDays.length===1?'day':'days'} and recorded ${weekLogs.length} ${weekLogs.length===1?'activity':'activities'}. See what worked and choose one practical adjustment.`,href:'/app/progress?tab=reviews',action:'Review my week'};
 else if(currentPlan)nextStep={kind:'plan',eyebrow:'YOUR NEXT STEP',title:'Use your plan, then record what happened',detail:`${template?.name||'Your saved plan'} · ${planDays.length} available ${planDays.length===1?'day':'days'} · ${currentPlan.minutes} minutes. Your backup option is available when the full plan does not fit.`,href:'/app/progress?tab=plan',action:'Open my plan'};
 else if(weekLogs.length)nextStep={kind:'activity',eyebrow:'YOUR NEXT STEP',title:'Keep your activity record up to date',detail:`You have recorded ${weekLogs.length} ${weekLogs.length===1?'activity':'activities'} this week. Add what happened next so your review reflects your real week.`,href:'/app/progress?tab=activity',action:'Record an activity'};
 else nextStep={kind:'start',eyebrow:'YOUR NEXT STEP',title:'Build a week that fits your life',detail:'Choose a few available days, a realistic amount of time and a shorter backup option before you begin.',href:'/app/progress?tab=plan',action:'Create my weekly plan'};

 const activePath=paths.filter(path=>path?.next_slug&&(Number(path.opened)>0||Number(path.completed)>0)&&Number(path.completed)<Number(path.total)).sort((a,b)=>(Number(b.opened)+Number(b.completed))-(Number(a.opened)+Number(a.completed)))[0]||null;
 const learning=recent[0]?{title:recent[0].title,detail:recent[0].viewed_at?`Last viewed ${new Date(recent[0].viewed_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone})}`:'Recently viewed',href:articleHref(recent[0]),action:'Continue reading',path:activePath?{label:activePath.label,completed:Number(activePath.completed)||0,total:Number(activePath.total)||0,href:`/answers/${activePath.next_slug}`} :null}:{title:'Find one answer worth returning to',detail:'Browse checked Knowledge by the question you want to solve.',href:'/knowledge',action:'Explore Knowledge',path:null};

 let continuation;
 if(latestChat&&nextStep.kind!=='conversation')continuation={kind:'conversation',eyebrow:'ASK FITROOTED',title:compact(latestChat.question),detail:'Continue your latest saved conversation.',href:'/ai',action:'Open Knowledge Coach'};
 else if(kits[0])continuation={kind:'kit',eyebrow:'MY LIBRARY',title:kits[0].title,detail:`${kits.length} purchased ${kits.length===1?'Kit':'Kits'} available in your library.`,href:'/app/library?tab=kits',action:'Open My Library'};
 else if(latestSaved)continuation={kind:'saved',eyebrow:'MY LIBRARY',title:latestSaved.snapshot?.title||'Saved Knowledge',detail:`${saved.length} saved ${saved.length===1?'item':'items'} in your library.`,href:'/app/library?tab=saved',action:'Open My Library'};
 else continuation={kind:'library',eyebrow:'MY LIBRARY',title:'Keep useful Knowledge together',detail:'Save an answer when you want to return to it.',href:'/knowledge',action:'Explore Knowledge'};

 const hasPersonalWork=plans.length||logs.length||chats.length||saved.length||kits.length||recent.length||list(data?.knowledge_system?.progress).length||list(data?.knowledge_plan_items).length||list(data?.saved_actions).length||list(data?.daily_routines?.routines).length||list(data?.daily_routines?.runs).length||list(data?.wellness_actions).length||list(data?.term_records).length;
 return {
  isNew:!hasPersonalWork,
  nextStep,
  learning,
  week:{from:week.from,to:week.to,plannedDays:planDays.length,recorded:weekLogs.length,minutes:weekLogs.reduce((total,item)=>total+(Number(item.minutes)||0),0),canReview},
  continuation,
 };
}
