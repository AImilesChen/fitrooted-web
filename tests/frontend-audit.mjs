import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {routeMap,isPrivate} from '../lib/routes.mjs';
import {work} from '../lib/design-data.js';
const base=process.env.TEST_URL||'http://127.0.0.1:4175';
const pages=[...routeMap.keys()].filter(p=>!isPrivate(p));
pages.push('/preview','/preview/states',...work.map(([p])=>'/preview'+p),...['content','sources','orders','support'].map(p=>'/preview/admin/'+p));
const sitemap=await (await fetch(base+'/sitemap.xml')).text();
const indexed=new Set([...sitemap.matchAll(/<loc>https:\/\/fitrooted\.com([^<]*)<\/loc>/g)].map(([,path])=>path||'/'));
const links=new Set(),assets=new Set(),report=[];
for(const path of pages){
 const r=await fetch(base+path);assert.equal(r.status,200,path);const html=await r.text();
 assert.doesNotMatch(r.headers.get('x-robots-tag')||'',/noindex/,path);
 assert.match(html,indexed.has(path)?/<meta name="robots" content="index, follow"\/>/:/<meta name="robots" content="noindex, (?:follow|nofollow)"\/>/,path);
 if(indexed.has(path))assert.ok(html.includes(`<link rel="canonical" href="https://fitrooted.com${path==='/'?'':path}"/>`),path+' canonical');
 assert.match(html,/<html[^>]*lang="en"/,path);assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,path+' must have one h1');
 assert.match(html,/<title>[^<]+<\/title>/,path);
 for(const [,href] of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)){
   if(href==='#main'){assert.match(html,/id="main"/);continue;}
   assert.notEqual(href,'#',path);if(href.startsWith('/')&&href!=='/missing-page')links.add(href.replaceAll('&amp;','&'));
 }
 for(const [,src] of html.matchAll(/<img\b[^>]*src="([^"]+)"/g))if(src.startsWith('/'))assets.add(src);
 report.push({path,status:r.status});
}
for(const path of links){const r=await fetch(base+path);assert.equal(r.status,200,'link '+path);}
for(const path of assets){const r=await fetch(base+path);assert.equal(r.status,200,'asset '+path);assert.match(r.headers.get('content-type')||'',/^image\//);}
const result={result:'PASS',base,pages:report.length,indexed:indexed.size,internalLinks:links.size,imageAssets:assets.size,checks:['page status','single h1','English document','title','selective indexing','canonical URL','internal links','image response'],routes:report};
if(process.env.AUDIT_OUTPUT)await writeFile(process.env.AUDIT_OUTPUT,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,routes:undefined},null,2));
