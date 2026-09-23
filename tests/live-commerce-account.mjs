import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';

const base=process.env.TEST_URL;
if(!base)throw new Error('TEST_URL is required.');
const origin=process.env.SITE_ORIGIN||new URL(base).origin;
const id='commerce-e2e-'+randomUUID(),token=randomBytes(32).toString('hex');
const hash=createHash('sha256').update(token).digest('hex'),csrf=randomUUID();
const created=new Date().toISOString(),expires=new Date(Date.now()+15*60_000).toISOString();
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const npx=process.platform==='win32'?'npx.cmd':'npx';
function sql(command){
 const result=spawnSync(npx,['wrangler','d1','execute','DB','--remote','--command',command],{cwd:new URL('..',import.meta.url),encoding:'utf8',windowsHide:true,env:{...process.env,WRANGLER_LOG:'none'}});
 if(result.status!==0)throw new Error('Remote D1 command failed: '+(result.stderr||result.stdout||'unknown error').slice(-800));
}
const headers={cookie:`__Host-fitrooted=${token}`,origin,'content-type':'application/json','x-csrf-token':csrf};
const productId='beginner-strength-kit';
async function request(path,body){return fetch(base+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})});}
async function expectStatus(response,status,label){if(response.status!==status)assert.equal(response.status,status,`${label}: ${(await response.text()).slice(0,500)}`);}

try{
 sql(`INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(${quote(id)},${quote(id)},${quote(id+'@example.test')},${quote(created)},${quote(created)},${quote(CONSENT_VERSION)}); INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(${quote(hash)},${quote(id)},${quote(expires)},${quote(csrf)});`);
 const productResponse=await request('/api/commerce/product?id='+productId);await expectStatus(productResponse,200,'product');
 const {product,checkout_ready,test_mode}=await productResponse.json();
 assert.equal(checkout_ready,true);assert.equal(test_mode,true);assert.equal(product.id,productId);
 const page=await (await fetch(base+'/guides/'+product.slug)).text();
 assert.ok(page.includes(product.title));assert.ok(page.includes(product.summary));
 const checkoutResponse=await request('/api/commerce/checkout',{request_id:randomUUID(),immediate_delivery:true,product_id:productId});
 await expectStatus(checkoutResponse,200,'Stripe Test checkout');
 const checkout=await checkoutResponse.json();
 assert.equal(checkout.test_mode,true);assert.equal(new URL(checkout.url).origin,'https://checkout.stripe.com');
 const ordersResponse=await request('/api/commerce/orders');await expectStatus(ordersResponse,200,'orders');
 const {orders}=await ordersResponse.json(),order=orders.find(item=>item.id===checkout.order_id);
 assert.equal(order.status,'pending');assert.equal(order.product_id,product.id);assert.equal(order.title,product.title);
 assert.equal(order.summary,product.summary);assert.equal(order.amount_cents,product.amountCents);
 assert.deepEqual(order.files.map(file=>file.filename),product.files.map(file=>file.filename));
 const download=await request(`/api/commerce/orders/${order.id}/download-link`,{file_id:product.files[0].id});
 await expectStatus(download,403,'pending order has no download');
 const anonymous=await fetch(base+'/api/commerce/orders',{headers:{origin}});assert.equal(anonymous.status,401);
 console.log(JSON.stringify({result:'PASS',product:product.id,amount_cents:order.amount_cents,files:order.files.length,
  checks:['real Stripe Test checkout session','page and order descriptions match catalog','no access before payment','anonymous rejected'],syntheticUserRemoved:true}));
}finally{
 sql(`DELETE FROM commerce_entitlements WHERE user_id=${quote(id)}; DELETE FROM commerce_order_items WHERE order_id IN (SELECT id FROM pdf_orders WHERE user_id=${quote(id)}); DELETE FROM pdf_orders WHERE user_id=${quote(id)}; DELETE FROM users WHERE id=${quote(id)};`);
}
