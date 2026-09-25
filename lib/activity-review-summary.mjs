const shift=(date,days)=>new Date(Date.parse(`${date}T12:00:00Z`)+days*86400000).toISOString().slice(0,10);
const totals=rows=>({entries:rows.length,days:new Set(rows.map(row=>row.date)).size,minutes:rows.reduce((sum,row)=>sum+Number(row.minutes||0),0),linked:rows.filter(row=>row.plan_version_id).length});
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')&&!Number.isNaN(Date.parse(`${value}T12:00:00Z`));
const empty=()=>({entries:0,days:0,minutes:0,linked:0});

export function reviewPeriodSummary(logs,range){
 if(!validDate(range?.from)||!validDate(range?.to)||range.from>range.to)return {current:empty(),previous:empty(),currentRows:[],previousRange:{from:'',to:''},change:{entries:0,days:0,minutes:0}};
 const rows=Array.isArray(logs)?logs:[],span=Math.max(1,Math.round((Date.parse(range.to)-Date.parse(range.from))/86400000)+1),previousRange={from:shift(range.from,-span),to:shift(range.from,-1)};
 const select=(from,to)=>rows.filter(row=>row?.date>=from&&row.date<=to&&row.timezone===range.timezone);
 const currentRows=select(range.from,range.to),previousRows=select(previousRange.from,previousRange.to),current=totals(currentRows),previous=totals(previousRows);
 return {current,previous,currentRows,previousRange,change:{entries:current.entries-previous.entries,days:current.days-previous.days,minutes:current.minutes-previous.minutes}};
}

export function weeklyActivityTrend(logs,to,timezone,weeks=8){
 if(!validDate(to))return [];
 const rows=Array.isArray(logs)?logs:[],count=Math.min(12,Math.max(2,Number(weeks)||8));
 return Array.from({length:count},(_,index)=>{
  const end=shift(to,-7*(count-index-1)),from=shift(end,-6),period=rows.filter(row=>row?.date>=from&&row.date<=end&&row.timezone===timezone),summary=totals(period);
  return {from,to:end,label:`${from.slice(5)}–${end.slice(5)}`,...summary};
 });
}
