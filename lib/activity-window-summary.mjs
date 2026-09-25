const isoDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')?value:null;

export function activityWindowSummary(logs,to,timezone){
 const end=isoDate(to)||new Date().toISOString().slice(0,10);
 const endTime=Date.parse(end+'T00:00:00Z');
 const from=new Date(endTime-6*86400000).toISOString().slice(0,10);
 const selected=(Array.isArray(logs)?logs:[]).filter(item=>item?.date>=from&&item.date<=end&&item.timezone===timezone);
 return Object.freeze({
  from,to:end,timezone,
  entries:selected.length,
  days:new Set(selected.map(item=>item.date)).size,
  minutes:selected.reduce((total,item)=>total+(Number.isFinite(Number(item.minutes))?Number(item.minutes):0),0),
  linked:selected.filter(item=>item.plan_version_id).length,
 });
}
