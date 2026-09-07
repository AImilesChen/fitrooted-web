import assert from 'node:assert/strict';
import {routeMap,isPrivate} from '../lib/routes.mjs';
const base=process.env.TEST_URL||'http://127.0.0.1:4175';
const checks=[];
for(const [path] of routeMap){const r=await fetch(base+path,{redirect:'manual'});assert.equal(r.status,isPrivate(path)?307:200,path);if(isPrivate(path))assert.match(r.headers.get('location'),/^\/login\?next=/);else {const body=await r.text();assert.match(body,/FitRooted/);assert.match(body,/noindex/);}checks.push(path);}
for(const path of ['/missing-page','/answers/invented','/knowledge/invented','/api/missing'])assert.equal((await fetch(base+path)).status,404,path);
for(const path of ['/privacy-policy','/terms-of-service'])assert.equal((await fetch(base+path,{redirect:'manual'})).status,308,path);
const found=await (await fetch(base+'/api/search?q=I%20only%20have%202%20days%20a%20week')).json();assert.equal(found.answers[0].slug,'two-days-a-week');assert.equal(found.status,'ready');
const empty=await (await fetch(base+'/api/search?q=unfindablexyz')).json();assert.deepEqual(empty.answers,[]);
assert.equal((await fetch(base+'/api/search?q='+'a'.repeat(121))).status,400);
for(const path of ['/api/checkout','/api/chat/messages','/api/data/delete']){const r=await fetch(base+path,{method:'POST'});assert.equal(r.status,401);const body=await r.json();assert.ok(body.request_id);assert.equal(body.code,'AUTH_REQUIRED');}
assert.equal((await fetch(base+'/api/payments/webhook',{method:'POST'})).status,503);
assert.equal((await fetch(base+'/preview/states')).status,200);
assert.equal((await fetch(base+'/api/auth/google',{method:'POST',body:'{}',headers:{'content-type':'application/json'}})).status,403);
assert.equal((await fetch(base+'/api/auth/google',{method:'POST',body:'{}',headers:{'content-type':'application/json',origin:base}})).status,503);
assert.equal((await fetch(base+'/api/auth/google',{method:'POST',body:'{',headers:{'content-type':'application/json',origin:base}})).status,400);
assert.equal((await fetch(base+'/api/checkout',{method:'PATCH'})).status,405);
const sitemap=await (await fetch(base+'/sitemap.xml')).text();assert.ok(!sitemap.includes('<loc>'));
console.log(JSON.stringify({result:'PASS',routes:checks.length,checks:['HTTP statuses','private redirects','unknown 404','alias 308','noindex','search validation','no draft retrieval','no fake writes','empty sitemap']},null,2));
