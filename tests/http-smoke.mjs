import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routeMap,isPrivate} from '../lib/routes.mjs';
const base=process.env.TEST_URL||'http://127.0.0.1:4175';
const checks=[];
const capabilities=await (await fetch(base+'/api/capabilities')).json();
for(const [path] of routeMap){const r=await fetch(base+path,{redirect:'manual'});assert.equal(r.status,path.startsWith('/admin')?404:isPrivate(path)?307:200,path);if(path.startsWith('/admin')){checks.push(path);continue;}if(isPrivate(path))assert.match(r.headers.get('location'),/^\/login\?next=/);else {const body=await r.text();assert.match(body,/FitRooted/);assert.match(body,/noindex/);}checks.push(path);}
for(const path of ['/missing-page','/answers/invented','/knowledge/invented','/api/missing'])assert.equal((await fetch(base+path)).status,404,path);
for(const path of ['/privacy-policy','/terms-of-service','/guides/fat-loss-strength-starter'])assert.equal((await fetch(base+path,{redirect:'manual'})).status,308,path);
const found=await (await fetch(base+'/api/search?q=I%20only%20have%202%20days%20a%20week')).json();assert.equal(found.answers[0].slug,'two-days-a-week');assert.equal(found.status,'ready');
const empty=await (await fetch(base+'/api/search?q=unfindablexyz')).json();assert.deepEqual(empty.answers,[]);
assert.equal((await fetch(base+'/api/search?q='+'a'.repeat(121))).status,400);
assert.equal((await fetch(base+'/api/checkout',{method:'POST'})).status,403);
const checkout=await fetch(base+'/api/checkout',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:'{}'});const checkoutError=await checkout.json();assert.ok((checkout.status===401&&checkoutError.code==='AUTH_REQUIRED')||(checkout.status===503&&checkoutError.code==='PAYMENT_UNAVAILABLE'),'Checkout rejects anonymous users whether configured or unavailable');
for(const path of ['/api/chat/messages','/api/data/delete']){const r=await fetch(base+path,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:'{}'});assert.equal(r.status,capabilities.google?401:503);assert.equal((await r.json()).code,capabilities.google?'AUTH_REQUIRED':'SERVICE_UNAVAILABLE');}
const unsigned=await fetch(base+'/api/payments/webhook',{method:'POST'});const unsignedError=await unsigned.json();assert.ok((unsigned.status===400&&unsignedError.code==='INVALID_SIGNATURE')||(unsigned.status===503&&unsignedError.code==='PAYMENT_UNAVAILABLE'),'Webhook rejects unsigned requests whether configured or unavailable');
assert.equal((await fetch(base+'/preview/states')).status,200);
assert.equal((await fetch(base+'/api/auth/google',{method:'POST',body:'{}',headers:{'content-type':'application/json'}})).status,403);
const auth=await fetch(base+'/api/auth/google',{method:'POST',body:'{}',headers:{'content-type':'application/json',origin:base}});assert.equal(auth.status,capabilities.google?200:503);if(capabilities.google)assert.equal(new URL((await auth.json()).url).origin,'https://accounts.google.com');
assert.equal(capabilities.payments,JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8')).vars.STRIPE_TEST_ENABLED==='true');assert.equal(typeof capabilities.google,'boolean');
const pdf=await fetch(base+'/downloads/fitrooted-starter-sample.pdf');assert.equal(pdf.status,200);assert.match(pdf.headers.get('content-type'),/pdf/);
const catalog=await (await fetch(base+'/api/commerce/catalog')).json();assert.deepEqual(catalog.products.map(product=>product.id),['free-fat-loss-starter-pack','fat-loss-starter-kit','beginner-strength-kit','consistency-restart-kit','planning-progress-kit','24-solar-terms-kit']);assert.equal(catalog.test_mode,true);
for(const productId of ['fat-loss-starter-kit','beginner-strength-kit','consistency-restart-kit','planning-progress-kit','24-solar-terms-kit']){const response=await fetch(base+'/api/commerce/product?id='+productId),body=await response.json();assert.equal(response.status,200,productId);assert.equal(body.product.id,productId);assert.equal(body.product.files.every(file=>file.deliveryStatus==='ready'),true,productId);assert.equal(body.test_mode,true,productId);if(productId==='24-solar-terms-kit'){assert.equal(body.product.amountCents,1400);assert.equal(body.product.files.length,4);}}
const sitemap=await (await fetch(base+'/sitemap.xml')).text();assert.ok(!sitemap.includes('<loc>'));
console.log(JSON.stringify({result:'PASS',routes:checks.length,checks:['HTTP statuses','private redirects','unknown 404','alias 308','noindex','search validation','no draft retrieval','no fake writes','five test products','empty sitemap']},null,2));
