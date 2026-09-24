import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

const base=process.env.TEST_URL;
if(!base)throw new Error('TEST_URL is required.');
const origin=process.env.SITE_ORIGIN||new URL(base).origin;
const primary='solar-kit-e2e-'+randomUUID(),other='solar-kit-other-'+randomUUID();
const token=randomBytes(32).toString('hex'),otherToken=randomBytes(32).toString('hex');
const csrf=randomUUID(),created=new Date().toISOString(),expires=new Date(Date.now()+15*60_000).toISOString();
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const npx=process.platform==='win32'?'npx.cmd':'npx';
function sql(command){
 const result=spawnSync(npx,['wrangler','d1','execute','DB','--remote','--command',command],{cwd:new URL('..',import.meta.url),encoding:'utf8',windowsHide:true,env:{...process.env,WRANGLER_LOG:'none'}});
 if(result.status!==0)throw new Error('Remote D1 command failed: '+(result.stderr||result.stdout||'unknown error').slice(-800));
}
const ownerHeaders={cookie:`__Host-fitrooted=${token}`,origin,'content-type':'application/json','x-csrf-token':csrf};
const otherHeaders={cookie:`__Host-fitrooted=${otherToken}`,origin};
async function request(path,body,headers=ownerHeaders){return fetch(base+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})});}
async function expect(response,status,label){if(response.status!==status)assert.equal(response.status,status,`${label}: ${(await response.text()).slice(0,500)}`);return response;}

try{
 sql(`INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(${quote(primary)},${quote(primary)},${quote(primary+'@example.test')},${quote(created)},${quote(created)},${quote(CONSENT_VERSION)}); INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(${quote(other)},${quote(other)},${quote(other+'@example.test')},${quote(created)},${quote(created)},${quote(CONSENT_VERSION)}); INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(${quote(createHash('sha256').update(token).digest('hex'))},${quote(primary)},${quote(expires)},${quote(csrf)}); INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(${quote(createHash('sha256').update(otherToken).digest('hex'))},${quote(other)},${quote(expires)},${quote(randomUUID())});`);
 const catalog=await (await expect(await request('/api/commerce/product?id=24-solar-terms-kit'),200,'product')).json();
 const {product,checkout_ready,test_mode}=catalog;
 assert.equal(checkout_ready,true);assert.equal(test_mode,true);assert.equal(product.amountCents,1400);assert.equal(product.files.length,4);
 const page=await (await expect(await fetch(base+'/guides/24-solar-terms-kit'),200,'product page')).text();
 assert.ok(page.includes(product.title));assert.ok(page.includes('Checkout opens securely with Stripe.'));assert.ok(page.includes('Print Edition'));assert.ok(page.includes('Mobile Edition'));
 const checkout=await (await expect(await request('/api/commerce/checkout',{request_id:randomUUID(),immediate_delivery:true,product_id:product.id}),200,'Stripe Test checkout')).json();
 assert.equal(checkout.test_mode,true);assert.equal(new URL(checkout.url).origin,'https://checkout.stripe.com');
 const orderPath=`/api/commerce/orders/${checkout.order_id}`;
 let orders=await (await expect(await request('/api/commerce/orders'),200,'My Library orders')).json();
 let order=orders.orders.find(item=>item.id===checkout.order_id);
 assert.equal(order.status,'pending');assert.equal(order.title,product.title);assert.equal(order.amount_cents,1400);
 assert.deepEqual(order.files.map(file=>file.filename),product.files.map(file=>file.filename));
 await expect(await request(orderPath+'/download-link',{file_id:product.files[0].id}),403,'no download before confirmation');
 // A synthetic paid state verifies the delivery path without charging a card.
 sql(`UPDATE pdf_orders SET status='paid',updated_at=${quote(new Date().toISOString())} WHERE id=${quote(checkout.order_id)} AND user_id=${quote(primary)};`);
 orders=await (await expect(await request('/api/commerce/orders'),200,'confirmed My Library orders')).json();
 order=orders.orders.find(item=>item.id===checkout.order_id);assert.equal(order.status,'paid');assert.equal(order.download_available,true);
 for(const file of product.files){
  const signed=await (await expect(await request(orderPath+'/download-link',{file_id:file.id}),200,`signed link ${file.id}`)).json();
  assert.equal(signed.filename,file.filename);
  await expect(await request(signed.url,undefined,otherHeaders),404,`other account ${file.id}`);
  await expect(await fetch(base+signed.url),401,`anonymous ${file.id}`);
  const response=await expect(await request(signed.url),200,`private download ${file.id}`);
  assert.match(response.headers.get('content-type'),/application\/pdf/);
  assert.match(response.headers.get('cache-control'),/private, no-store/);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length,file.bytes,`byte length ${file.id}`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,`SHA-256 ${file.id}`);
 }
 console.log(JSON.stringify({result:'PASS',product:product.id,amount_cents:1400,files:product.files.length,checks:['Stripe Test checkout session','same title, price and file list before and after checkout','no pending download','owner-only signed downloads','all four private PDFs match manifest SHA-256'],syntheticUsersRemoved:true}));
}finally{
 sql(`DELETE FROM commerce_entitlements WHERE user_id IN (${quote(primary)},${quote(other)}); DELETE FROM commerce_order_items WHERE order_id IN (SELECT id FROM pdf_orders WHERE user_id IN (${quote(primary)},${quote(other)})); DELETE FROM pdf_orders WHERE user_id IN (${quote(primary)},${quote(other)}); DELETE FROM sessions WHERE user_id IN (${quote(primary)},${quote(other)}); DELETE FROM users WHERE id IN (${quote(primary)},${quote(other)});`);
}
