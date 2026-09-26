import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {handlePayments,paymentReady,subscriptionEntitlement,stripe} from '../lib/payments.mjs';
import {sha256} from '../lib/member-store.mjs';
function database(){
 const sql=new DatabaseSync(':memory:');for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort().map(f=>f.slice(0,-4)))sql.exec(readFileSync(new URL('../migrations/'+name+'.sql',import.meta.url),'utf8'));
 const prepare=query=>({bind(...values){return {first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)}),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})};}});
 return {sql,prepare,batch:async statements=>{sql.exec('BEGIN');try{const output=[];for(const s of statements)output.push(await s.run());sql.exec('COMMIT');return output;}catch(error){sql.exec('ROLLBACK');throw error;}}};
}
async function fixture(){
 const DB=database();for(const name of ['alice','bob']){DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run(name,name,name+'@example.org','2026-01-01','2026-01-01','2026-09-07');DB.sql.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(await sha256((name==='alice'?'a':'b').repeat(64)),name,'2099-01-01','csrf-'+name);}
 return {DB,SITE_URL:'https://fitrooted.com',AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'fixture',AI_ENABLED:'true',DEEPSEEK_API_KEY:'fixture',STRIPE_TEST_ENABLED:'true',STRIPE_SECRET_KEY:'sk_test_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',STRIPE_PRICE_ID:'price_fixture'};
}
const request=(path,body,user='alice',headers={})=>new Request('https://fitrooted.com'+path,{method:'POST',headers:{origin:'https://fitrooted.com',cookie:'__Host-fitrooted='+(user==='alice'?'a':'b').repeat(64),'x-csrf-token':'csrf-'+user,'content-type':'application/json',...headers},body:JSON.stringify(body)});
async function webhook(env,event,seconds=Math.floor(Date.now()/1000),bodyOverride){
 const body=bodyOverride??JSON.stringify(event),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(seconds+'.'+body))),v=>v.toString(16).padStart(2,'0')).join('');
 return new Request('https://fitrooted.com/api/payments/webhook',{method:'POST',headers:{'stripe-signature':`t=${seconds},v1=${signature}`},body});
}
const membershipPrice=(overrides={})=>({id:'price_fixture',livemode:false,active:true,type:'recurring',currency:'usd',unit_amount:1299,unit_amount_decimal:'1299',billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'},...overrides});
function sub(overrides={}){const now=Math.floor(Date.now()/1000);return {id:'sub_fixture',livemode:false,customer:'cus_alice',metadata:{fitrooted_user_id:'alice'},status:'active',cancel_at_period_end:false,items:{data:[{quantity:1,current_period_start:now-60,current_period_end:now+86400*30,price:membershipPrice()}],has_more:false},latest_invoice:{id:'in_fixture',livemode:false,status:'paid'},...overrides};}
const event=(id,type='customer.subscription.updated',object={id:'sub_fixture'})=>({id:'evt_'+id,livemode:false,type,data:{object}});
test('completed checkout clears only its own pending lock while Basil invoices grant access without the removed paid field',async()=>{
 const env=await fixture();mapped(env);const expiry=Math.floor(Date.now()/1000)+3600;
 env.DB.sql.prepare('INSERT INTO payment_checkouts(user_id,request_key,expires_at,plan_code) VALUES(?,?,?,?)').run('alice','request-one',expiry,'standard');
 const completed={id:'cs_fixture',status:'complete',customer:'cus_alice',subscription:'sub_fixture',expires_at:expiry-1};
 const deps={fetch:async()=>Response.json(sub())};
 assert.equal((await handlePayments(await webhook(env,event('oldcheckout','checkout.session.completed',completed)),env,deps)).status,200);
 assert.equal(env.DB.sql.prepare('SELECT COUNT(*) AS n FROM payment_checkouts').get().n,1);
 assert.equal((await subscriptionEntitlement(env.DB,'alice')).limit,150);
 completed.expires_at=expiry;
 assert.equal((await handlePayments(await webhook(env,event('thischeckout','checkout.session.completed',completed)),env,deps)).status,200);
 assert.equal(env.DB.sql.prepare('SELECT COUNT(*) AS n FROM payment_checkouts').get().n,0);env.DB.sql.close();
});
const incompatiblePrices=[
 ['wrong amount',{unit_amount:1999,unit_amount_decimal:'1999'}],
 ['missing amount',{unit_amount:null}],
 ['fractional decimal',{unit_amount_decimal:'1299.5'}],
 ['tiered',{billing_scheme:'tiered',tiers_mode:'graduated',tiers:[{up_to:'inf',unit_amount:1299}]}],
 ['transformed quantity',{transform_quantity:{divide_by:10,round:'up'}}],
 ['custom amount',{custom_unit_amount:{enabled:true}}],
 ['metered',{recurring:{interval:'month',interval_count:1,usage_type:'metered',meter:'mtr_fixture'}}],
 ['multiple months',{recurring:{interval:'month',interval_count:3,usage_type:'licensed'}}],
 ['currency options',{currency_options:{eur:{unit_amount:1299}}}],
];
test('another plan replaces a completed legacy checkout but never an open checkout',async()=>{
 for(const complete of [false,true]){const env=await fixture();mapped(env);env.STRIPE_PLUS_PRICE_ID='price_plus';const expiry=Math.floor(Date.now()/1000)+3600;
 env.DB.sql.prepare('INSERT INTO payment_checkouts(user_id,request_key,expires_at,plan_code) VALUES(?,?,?,?)').run('alice','legacy',expiry,'standard');
 const fetcher=async url=>{if(url.includes('/subscriptions?'))return Response.json({data:[],has_more:false});if(url.includes('/prices/'))return Response.json(membershipPrice({id:'price_plus',unit_amount:2499,unit_amount_decimal:'2499'}));if(url.includes('/checkout/sessions?'))return Response.json({data:complete?[{livemode:false,status:'complete',mode:'subscription',customer:'cus_alice',expires_at:expiry}]:[]});return Response.json({id:'cs_plus',livemode:false,url:'https://checkout.stripe.com/c/pay/plus'});};
 const r=await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID(),plan:'plus'}),env,{fetch:fetcher});assert.equal(r.status,complete?200:409);assert.equal(env.DB.sql.prepare('SELECT plan_code FROM payment_checkouts').get().plan_code,complete?'plus':'standard');env.DB.sql.close();}
});
function mapped(env){env.DB.sql.prepare('INSERT INTO payment_customers VALUES(?,?,?)').run('alice','cus_alice','2026-01-01');}

test('billing is strictly test-only and enforces authentication, CSRF, server-side price',async()=>{
 const env=await fixture();assert.equal(paymentReady(env),true);assert.equal(paymentReady({...env,STRIPE_SECRET_KEY:'sk_live_fixture'}),false);assert.equal(paymentReady({...env,AI_ENABLED:'false'}),false);
 assert.equal(paymentReady({...env,STRIPE_LIVE_ENABLED:'true'}),false);
 let calls=0;const deps={fetch:async()=>{calls++;throw new Error('must not call');}};
 await assert.rejects(stripe({...env,STRIPE_SECRET_KEY:'sk_live_fixture'},'refunds',{payment_intent:'pi_fixture'},null,deps.fetch),{code:'PAYMENT_UNAVAILABLE'});
 await assert.rejects(stripe({...env,STRIPE_LIVE_ENABLED:'true'},'refunds',{payment_intent:'pi_fixture'},null,deps.fetch),{code:'PAYMENT_UNAVAILABLE'});
 assert.equal((await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID()}),{...env,STRIPE_SECRET_KEY:'sk_live_fixture'},deps)).status,503);
 assert.equal((await handlePayments(request('/api/checkout',{},'alice',{'x-csrf-token':'bad'}),env,deps)).status,403);
 assert.equal((await handlePayments(request('/api/checkout',{},'alice',{origin:'https://evil.example'}),env,deps)).status,403);
 assert.equal((await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID(),price:'price_evil'}),env,deps)).status,400);assert.equal(calls,0);env.DB.sql.close();
});

test('checkout uses fixed monthly USD price, owner mapping and stable retry key without granting rights',async()=>{
 const env=await fixture(),calls=[];const fetcher=async(url,options)=>{calls.push({url,options});if(url.endsWith('/customers'))return Response.json({id:'cus_alice',livemode:false});if(url.includes('/subscriptions?'))return Response.json({data:[],has_more:false});if(url.includes('/prices/'))return Response.json(membershipPrice());return Response.json({id:'cs_test_fixture',livemode:false,url:'https://checkout.stripe.com/c/pay/test'});};
 for(let i=0;i<2;i++)assert.equal((await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID()}),env,{fetch:fetcher})).status,200);
 const sessions=calls.filter(c=>c.url.endsWith('/checkout/sessions'));assert.equal(sessions.length,2);assert.equal(sessions[0].options.headers['Idempotency-Key'],sessions[1].options.headers['Idempotency-Key']);const body=new URLSearchParams(sessions[0].options.body);assert.equal(body.get('line_items[0][price]'),'price_fixture');assert.equal(body.get('subscription_data[metadata][fitrooted_user_id]'),'alice');assert.equal(body.get('success_url'),'https://fitrooted.com/checkout/return');assert.equal(body.has('customer_email'),false);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);env.DB.sql.close();
});

test('checkout rejects changed amount and non-fixed pricing before creating a hosted checkout',async()=>{
 for(const [label,override] of incompatiblePrices){const env=await fixture();let sessions=0;const fetcher=async(url)=>{if(url.endsWith('/customers'))return Response.json({id:'cus_alice',livemode:false});if(url.includes('/subscriptions?'))return Response.json({data:[],has_more:false});if(url.includes('/prices/'))return Response.json(membershipPrice(override));sessions++;return Response.json({id:'cs_test_fixture',livemode:false,url:'https://checkout.stripe.com/c/pay/test'});};const result=await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID()}),env,{fetch:fetcher});assert.equal(result.status,503,label);assert.equal(sessions,0,label);assert.equal(env.DB.sql.prepare('SELECT COUNT(*) AS n FROM payment_checkouts').get().n,0,label);env.DB.sql.close();}
});

test('webhook paid invoices cannot grant the displayed membership for incompatible prices',async()=>{
 const env=await fixture();mapped(env);let current=sub();const deps={fetch:async()=>Response.json(current)};
 await handlePayments(await webhook(env,event('baseline')),env,deps);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,true);
 for(const [index,[label,override]] of incompatiblePrices.entries()){current=sub();current.items.data[0].price=membershipPrice(override);assert.equal((await handlePayments(await webhook(env,event('configuration'+index)),env,deps)).status,200,label);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false,label);assert.equal(env.DB.sql.prepare('SELECT status FROM subscriptions').get().status,'unsupported_price',label);}
 env.DB.sql.close();
});

test('portal resolves current owner only and remains available with AI disabled',async()=>{
 const env=await fixture();mapped(env);let customer;
 const fetcher=async(_url,options)=>{customer=new URLSearchParams(options.body).get('customer');return Response.json({url:'https://billing.stripe.com/p/session/test'});};
 assert.equal((await handlePayments(request('/api/subscription/portal',{},'bob'),env,{fetch:fetcher})).status,404);
 assert.equal((await handlePayments(request('/api/subscription/portal',{}),{...env,AI_ENABLED:'false'},{fetch:fetcher})).status,200);assert.equal(customer,'cus_alice');env.DB.sql.close();
});

test('webhooks reject tampering, stale signatures, live events and oversized bodies before Stripe fetch',async()=>{
 const env=await fixture();let calls=0;const deps={fetch:async()=>{calls++;}};
 assert.equal((await handlePayments(await webhook(env,event('stale'),Math.floor(Date.now()/1000)-301),env,deps)).status,400);
 assert.equal((await handlePayments(await webhook(env,{...event('live'),livemode:true}),env,deps)).status,400);
 const signed=await webhook(env,event('tamper'));const bad=new Request(signed.url,{method:'POST',headers:signed.headers,body:JSON.stringify(event('different'))});assert.equal((await handlePayments(bad,env,deps)).status,400);
 assert.equal((await handlePayments(await webhook(env,event('huge'),undefined,'x'.repeat(131073)),env,deps)).status,413);assert.equal(calls,0);env.DB.sql.close();
});

test('paid current subscription grants 150, deduplicates webhook, stale event fetches latest canceled state',async()=>{
 const env=await fixture();mapped(env);let current=sub(),calls=0;const deps={fetch:async()=>{calls++;return Response.json(current);}};
 assert.equal((await handlePayments(await webhook(env,event('first')),env,deps)).status,200);let rights=await subscriptionEntitlement(env.DB,'alice');assert.equal(rights.active,true);assert.equal(rights.limit,150);assert.equal((await subscriptionEntitlement(env.DB,'bob')).active,false);
 await handlePayments(await webhook(env,event('first')),env,deps);assert.equal(calls,1);
 current=sub({status:'canceled'});await handlePayments(await webhook(env,event('old','customer.subscription.created')),env,deps);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);assert.equal(calls,2);env.DB.sql.close();
});

test('unpaid, wrong-price, expired and checkout completed alone do not grant access',async()=>{
 const env=await fixture();mapped(env);let current=sub({latest_invoice:{livemode:false,status:'open',paid:false}});const deps={fetch:async()=>Response.json(current)};
 await handlePayments(await webhook(env,event('unpaid','checkout.session.completed',{subscription:'sub_fixture'})),env,deps);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);
 current=sub();current.items.data[0].price.id='price_other';await handlePayments(await webhook(env,event('wrongprice')),env,deps);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);
 current=sub();current.items.data[0].current_period_start=100;current.items.data[0].current_period_end=200;await handlePayments(await webhook(env,event('expired')),env,deps);const expired=await subscriptionEntitlement(env.DB,'alice');assert.equal(expired.active,false);assert.deepEqual(expired.previous,{plan:'standard',state:'expired',period_end:'1970-01-01T00:03:20.000Z'});
 current=sub({cancel_at_period_end:true});await handlePayments(await webhook(env,event('cancelrenewal','invoice.paid',{parent:{subscription_details:{subscription:'sub_fixture'}}})),env,deps);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,true);assert.equal((await subscriptionEntitlement(env.DB,'alice')).cancel_at_period_end,true);env.DB.sql.close();
});

test('subscription metadata cannot transfer entitlement between customers',async()=>{
 const env=await fixture();mapped(env);const response=await handlePayments(await webhook(env,event('ownership')),env,{fetch:async()=>Response.json(sub({metadata:{fitrooted_user_id:'bob'}}))});assert.equal(response.status,400);assert.equal((await subscriptionEntitlement(env.DB,'bob')).active,false);assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);env.DB.sql.close();
});

test('a delayed earlier Stripe snapshot cannot overwrite a newer cancellation',async()=>{
 const env=await fixture();mapped(env);let release,started;const entered=new Promise(resolve=>{started=resolve;});const waiting=new Promise(resolve=>{release=resolve;});let calls=0;
 const deps={fetch:async()=>{calls++;if(calls===1){started();await waiting;return Response.json(sub());}return Response.json(sub({status:'canceled'}));}};
 const first=handlePayments(await webhook(env,event('concurrent1')),env,deps);await entered;
 const second=await handlePayments(await webhook(env,event('concurrent2')),env,deps);assert.equal(second.status,200);release();assert.equal((await first).status,200);
 assert.equal(env.DB.sql.prepare('SELECT status FROM subscriptions').get().status,'canceled');assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);env.DB.sql.close();
});



test('Plus checkout validates its own price and grants 400 only after a verified subscription',async()=>{
 const env=await fixture();env.STRIPE_PLUS_PRICE_ID='price_plus';mapped(env);
 const price=membershipPrice({id:'price_plus',unit_amount:2499,unit_amount_decimal:'2499'});
 let sent;
 const fetcher=async(url,options)=>{if(url.includes('/subscriptions?'))return Response.json({data:[],has_more:false});if(url.includes('/prices/'))return Response.json(price);sent=new URLSearchParams(options.body);return Response.json({id:'cs_plus',livemode:false,url:'https://checkout.stripe.com/c/pay/plus'});};
 assert.equal((await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID(),plan:'plus'}),env,{fetch:fetcher})).status,200);
 assert.equal(sent.get('line_items[0][price]'),'price_plus');assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);
 assert.equal((await handlePayments(request('/api/checkout',{request_id:crypto.randomUUID(),plan:'unsupported'}),env,{fetch:fetcher})).status,400);
 const current=sub();current.items.data[0].price=price;
 assert.equal((await handlePayments(await webhook(env,event('pluspaid')),env,{fetch:async()=>Response.json(current)})).status,200);
 assert.equal((await subscriptionEntitlement(env.DB,'alice')).limit,400);
 current.items.data[0].price={...price,unit_amount:1299,unit_amount_decimal:'1299'};
 await handlePayments(await webhook(env,event('pluswrong')),env,{fetch:async()=>Response.json(current)});
 assert.equal((await subscriptionEntitlement(env.DB,'alice')).active,false);env.DB.sql.close();
});
