import {readdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
const dir=process.argv[2]||'performance';
const rows=[];
for(const name of await readdir(dir)){
 if(!name.endsWith('.report.json'))continue;
 const report=JSON.parse(await readFile(path.join(dir,name),'utf8'));
 if(report.runtimeError)throw new Error(`${name}: ${report.runtimeError.code}`);
 rows.push({file:name,url:report.finalDisplayedUrl||report.finalUrl,tool:report.lighthouseVersion,date:report.fetchTime,formFactor:report.configSettings.formFactor,scores:Object.fromEntries(Object.entries(report.categories).map(([k,v])=>[k,v.score])),LCP:report.audits['largest-contentful-paint'].numericValue,CLS:report.audits['cumulative-layout-shift'].numericValue,TBT:report.audits['total-blocking-time'].numericValue,FCP:report.audits['first-contentful-paint'].numericValue,bytes:report.audits['total-byte-weight'].numericValue,failures:Object.entries(report.audits).filter(([,v])=>v.score!==null&&v.score<1&&v.scoreDisplayMode!=='informative').map(([id,v])=>({id,title:v.title,value:v.displayValue}))});
}
if(rows.length!==18)throw new Error(`Expected 18 reports, received ${rows.length}`);
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const groups=[];
for(const url of [...new Set(rows.map(r=>r.url))])for(const device of ['mobile','desktop']){
 const set=rows.filter(r=>r.url===url&&r.formFactor===device);if(!set.length)continue;
 groups.push({url,device,runs:set.length,performance:median(set.map(r=>r.scores.performance))*100,LCP_ms:median(set.map(r=>r.LCP)),CLS:median(set.map(r=>r.CLS)),TBT_ms:median(set.map(r=>r.TBT)),bytes:median(set.map(r=>r.bytes))});
}
await writeFile(path.join(dir,'summary.json'),JSON.stringify({kind:'Synthetic Lighthouse lab baseline; GitHub-hosted runner; not real-user Core Web Vitals or multi-region testing',buildId:(await readFile(path.join(dir,'build-id.txt'),'utf8')).trim(),groups,rows},null,2));
console.log(JSON.stringify(groups,null,2));
