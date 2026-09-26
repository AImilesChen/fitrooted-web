import {DomainError,CONSENT_VERSION,exactKeys} from './member-domain.mjs';
import {authReady} from './google-auth.mjs';
import {sessionFor,rateLimit,stamp} from './member-store.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
import {assertAccountActive} from './account-freeze.mjs';
// Pinned schema: item-level billing periods. All endpoints here are TEST MODE ONLY.
const API_VERSION='2025-08-27.basil';
// Each membership is one licensed unit; verify amount as well as price ID. A matching
// price ID alone cannot guarantee that billing agrees with the displayed offer.
const fixedMonthlyPrice=(price,id,amount=1299)=>price?.id===id&&price.livemode===false&&price.type==='recurring'&&price.currency==='usd'&&price.unit_amount===amount&&
 (price.unit_amount_decimal==null||Number(price.unit_amount_decimal)===amount)&&price.billing_scheme==='per_unit'&&price.recurring?.interval==='month'&&price.recurring.interval_count===1&&price.recurring.usage_type==='licensed'&&
 !price.recurring.meter&&!price.transform_quantity&&!price.custom_unit_amount&&!price.tiers_mode&&(!price.tiers||price.tiers.length===0)&&(!price.currency_options||Object.keys(price.currency_options).length===0);
export const aiPlans={standard:{amount:1299,limit:150},plus:{amount:2499,limit:400}};
const planPrice=(env,plan)=>plan==='plus'?env.STRIPE_PLUS_PRICE_ID:env.STRIPE_PRICE_ID;
const verifiedPlan=(env,price)=>Object.keys(aiPlans).find(plan=>fixedMonthlyPrice(price,planPrice(env,plan),aiPlans[plan].amount));
const testModeOnly=env=>/^sk_test_/.test(env.STRIPE_SECRET_KEY||'')&&env.STRIPE_LIVE_ENABLED!=='true';
const configured=env=>!!env.DB&&testModeOnly(env)&&/^price_[A-Za-z0-9]+$/.test(env.STRIPE_PRICE_ID||'')&&/^whsec_/.test(env.STRIPE_WEBHOOK_SECRET||'');
export const paymentReady=env=>configured(env)&&env.STRIPE_TEST_ENABLED==='true'&&authReady(env)&&env.AI_ENABLED==='true'&&!!env.DEEPSEEK_API_KEY;
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const identifier=(value,prefix)=>typeof value==='string'&&new RegExp('^'+prefix+'_[A-Za-z0-9]+$').test(value);
const idOf=value=>typeof value==='string'?value:value?.id;
const failed=()=>new DomainError('PAYMENT_UNAVAILABLE','Billing could not be completed. Please try again later.',503);
export async function stripe(env,path,body,key,fetcher){
 // Reject a Live credential before any network request, including direct callers
 // such as refunds and account deletion. Live needs a separate implementation.
 if(!testModeOnly(env))throw failed();
 const response=await fetcher('https://api.stripe.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Stripe-Version':API_VERSION,...(body?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(key?{'Idempotency-Key':key}:{})},...(body?{body:new URLSearchParams(body).toString()}:{}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw failed();
 const result=await response.json();if(!result||typeof result!=='object'||result.livemode===true)throw failed();return result;
}
export async function subscriptionEntitlement(db,userId,now=new Date()){
 const seconds=Math.floor(new Date(now).getTime()/1000);
 const row=await db.prepare("SELECT id,plan_code,current_period_start,current_period_end,cancel_at_period_end FROM subscriptions s WHERE user_id=? AND status='active' AND paid=1 AND current_period_start<=? AND current_period_end>? AND NOT EXISTS(SELECT 1 FROM subscription_refund_periods r WHERE r.subscription_id=s.id AND r.period_start=s.current_period_start) AND NOT EXISTS(SELECT 1 FROM subscription_invoice_payments p JOIN billing_revocations r ON r.payment_intent_id=p.payment_intent_id WHERE p.subscription_id=s.id AND p.period_start=s.current_period_start) ORDER BY current_period_end DESC LIMIT 1").bind(userId,seconds,seconds).first();
 if(row)return {active:true,plan:row.plan_code,limit:aiPlans[row.plan_code]?.limit||150,period_start:new Date(row.current_period_start*1000).toISOString(),period_end:new Date(row.current_period_end*1000).toISOString(),cancel_at_period_end:!!row.cancel_at_period_end,previous:null};
 const previous=await db.prepare("SELECT plan_code,status,current_period_end FROM subscriptions WHERE user_id=? AND paid=1 ORDER BY current_period_end DESC,updated_at DESC LIMIT 1").bind(userId).first();
 return {active:false,limit:5,period_start:null,period_end:null,cancel_at_period_end:false,previous:previous?{plan:previous.plan_code,state:previous.current_period_end<=seconds?'expired':'ended',period_end:new Date(previous.current_period_end*1000).toISOString()}:null};
}
export async function customerFor(env,userId,fetcher){
 let row=await env.DB.prepare('SELECT customer_id FROM payment_customers WHERE user_id=?').bind(userId).first();if(row)return row.customer_id;
 const customer=await stripe(env,'customers',{'metadata[fitrooted_user_id]':userId},'fitrooted-test-customer-'+userId,fetcher);
 if(!identifier(customer.id,'cus')||customer.livemode!==false)throw failed();
 await env.DB.prepare('INSERT OR IGNORE INTO payment_customers(user_id,customer_id,created_at) VALUES(?,?,?)').bind(userId,customer.id,stamp()).run();
 row=await env.DB.prepare('SELECT customer_id FROM payment_customers WHERE user_id=?').bind(userId).first();if(!row)throw failed();return row.customer_id;
}
async function rawBody(request,limit=131072){
 if(Number(request.headers.get('content-length'))>limit)throw new DomainError('PAYLOAD_TOO_LARGE','Payload too large.',413);
 if(!request.body)throw new DomainError('INVALID_EVENT','Missing event.',400);
 const reader=request.body.getReader();let size=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new DomainError('PAYLOAD_TOO_LARGE','Payload too large.',413);}chunks.push(value);}}finally{reader.releaseLock();}
 const result=new Uint8Array(size);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength;}return result;
}
export async function verifyEvent(request,secret,now){
 const bytes=await rawBody(request),header=request.headers.get('stripe-signature')||'';
 if(header.length>4096)throw new DomainError('INVALID_SIGNATURE','Invalid signature.',400);
 const parts=header.split(',').map(p=>p.trim().split('=')),times=parts.filter(p=>p[0]==='t');
 if(times.length!==1||!/^\d+$/.test(times[0][1])||Math.abs(Math.floor(now/1000)-Number(times[0][1]))>300)throw new DomainError('INVALID_SIGNATURE','Invalid signature.',400);
 const prefix=new TextEncoder().encode(times[0][1]+'.'),signed=new Uint8Array(prefix.length+bytes.length);signed.set(prefix);signed.set(bytes,prefix.length);
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const expected=new Uint8Array(await crypto.subtle.sign('HMAC',key,signed));
 const valid=parts.filter(p=>p[0]==='v1'&&/^[a-f0-9]{64}$/i.test(p[1]||'')).some(([,signature])=>{let diff=0;for(let i=0;i<32;i++)diff|=expected[i]^parseInt(signature.slice(i*2,i*2+2),16);return diff===0;});
 if(!valid)throw new DomainError('INVALID_SIGNATURE','Invalid signature.',400);
 let event;try{event=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new DomainError('INVALID_EVENT','Invalid event.',400);}
 if(!identifier(event?.id,'evt')||event.livemode!==false||typeof event.type!=='string'||!event.data?.object)throw new DomainError('INVALID_EVENT','Only test events are supported.',400);return event;
}
async function processEvent(event,env,fetcher){
 if(await env.DB.prepare('SELECT id FROM payment_events WHERE id=?').bind(event.id).first())return;
 const object=event.data.object;
 if((event.type==='charge.refunded'&&object.refunded===true&&object.amount_refunded>=object.amount)||['charge.dispute.created','charge.dispute.funds_withdrawn'].includes(event.type)){
  const intent=idOf(object.payment_intent);if(identifier(intent,'pi'))await env.DB.prepare('INSERT OR IGNORE INTO billing_revocations(payment_intent_id,created_at) VALUES(?,?)').bind(intent,stamp()).run();
 }
 let subId;
 if(['customer.subscription.created','customer.subscription.updated','customer.subscription.deleted'].includes(event.type))subId=object.id;
 else if(['invoice.paid','invoice.payment_failed'].includes(event.type))subId=idOf(object.parent?.subscription_details?.subscription||object.subscription);
 else if(event.type==='checkout.session.completed')subId=idOf(object.subscription);
 if(!identifier(subId,'sub')){
  await env.DB.prepare('INSERT OR IGNORE INTO payment_events(id,type,processed_at) VALUES(?,?,?)').bind(event.id,event.type,stamp()).run();return;
 }
 // A monotonic fetch sequence prevents a slower, older snapshot overwriting a newer fetch.
 const version=await env.DB.prepare('INSERT INTO payment_sync(subscription_id,version) VALUES(?,1) ON CONFLICT(subscription_id) DO UPDATE SET version=version+1 RETURNING version').bind(subId).first();
 const sub=await stripe(env,'subscriptions/'+subId+'?expand[]=latest_invoice.payments',null,null,fetcher);
 if(sub.id!==subId||sub.livemode!==false)throw failed();
 const owner=await env.DB.prepare('SELECT user_id FROM payment_customers WHERE customer_id=?').bind(idOf(sub.customer)||'').first();
 // Unknown customers cannot grant account rights. We do not map by email or supplied client IDs.
 if(!owner){await env.DB.prepare('INSERT OR IGNORE INTO payment_events(id,type,processed_at) VALUES(?,?,?)').bind(event.id,event.type,stamp()).run();return;}
 if(sub.metadata?.fitrooted_user_id!==owner.user_id)throw new DomainError('INVALID_EVENT','Subscription ownership could not be verified.',400);
 const item=sub.items?.data?.[0],price=item?.price;
 const plan=verifiedPlan(env,price);
 const matching=sub.items?.data?.length===1&&!sub.items.has_more&&item.quantity===1&&!!plan;
 const start=item?.current_period_start,end=item?.current_period_end;
 const period=Number.isInteger(start)&&Number.isInteger(end)&&start<end;
 const invoice=sub.latest_invoice;
 if(period&&invoice?.payments?.data?.length===1&&!invoice.payments.has_more){const payment=invoice.payments.data[0],intent=idOf(payment.payment?.payment_intent);if(payment.status==='paid'&&payment.livemode===false&&identifier(intent,'pi'))await env.DB.prepare('INSERT OR REPLACE INTO subscription_invoice_payments(invoice_id,subscription_id,period_start,payment_intent_id) VALUES(?,?,?,?)').bind(invoice.id,sub.id,start,intent).run();}
 // Basil removed Invoice.paid; status on the freshly retrieved invoice is authoritative.
 const paid=matching&&period&&sub.status==='active'&&invoice&&typeof invoice==='object'&&invoice.status==='paid'&&invoice.livemode===false;
 const status=matching?sub.status:'unsupported_price';
 await env.DB.batch([
 env.DB.prepare(`INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at,plan_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET plan_code=excluded.plan_code,status=excluded.status,paid=excluded.paid,price_id=excluded.price_id,current_period_start=excluded.current_period_start,current_period_end=excluded.current_period_end,cancel_at_period_end=excluded.cancel_at_period_end,sync_version=excluded.sync_version,updated_at=excluded.updated_at WHERE subscriptions.user_id=excluded.user_id AND subscriptions.sync_version<=excluded.sync_version`).bind(sub.id,owner.user_id,idOf(sub.customer),price?.id||'',status,paid?1:0,period?start:0,period?end:0,sub.cancel_at_period_end?1:0,version.version,stamp(),plan||'standard'),
 env.DB.prepare('INSERT OR IGNORE INTO payment_events(id,type,processed_at) VALUES(?,?,?)').bind(event.id,event.type,stamp())]);
 // Release only this completed checkout's lock, never a newer checkout for the same user.
 if(event.type==='checkout.session.completed'&&object.status==='complete'&&idOf(object.customer)===idOf(sub.customer)&&Number.isInteger(object.expires_at))await env.DB.prepare('DELETE FROM payment_checkouts WHERE user_id=? AND expires_at=?').bind(owner.user_id,object.expires_at).run();
}
export async function handlePayments(request,env,deps={}){
 const path=new URL(request.url).pathname,fetcher=deps.fetch||fetch;
 try{
 if(!['/api/checkout','/api/subscription/portal','/api/payments/webhook'].includes(path))return json({code:'NOT_FOUND'},404);
 if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});
 if(path==='/api/payments/webhook'){
  if(!configured(env))throw failed();
  const event=await verifyEvent(request,env.STRIPE_WEBHOOK_SECRET,Date.now());await processEvent(event,env,fetcher);return json({received:true});
 }
 checkWriteOrigin(request);
 if(!configured(env)||!authReady(env))throw failed();
 const user=await sessionFor(env.DB,request);if(!user)throw new DomainError('AUTH_REQUIRED','Sign in to continue.',401);
 if(request.headers.get('x-csrf-token')!==user.csrf)throw new DomainError('CSRF_REJECTED','Reload this page before trying again.',403);
 await rateLimit(env.DB,'billing:'+user.id,6);
 const data=await readBoundedJson(request);
 if(path==='/api/subscription/portal'){
  exactKeys(data,[]);
  const owner=await env.DB.prepare('SELECT customer_id FROM payment_customers WHERE user_id=?').bind(user.id).first();if(!owner)throw new DomainError('NO_SUBSCRIPTION','There is no billing account to manage.',404);
  const portal=await stripe(env,'billing_portal/sessions',{customer:owner.customer_id,return_url:env.SITE_URL+'/account/billing'},null,fetcher);
  if(!portal.url||new URL(portal.url).origin!=='https://billing.stripe.com')throw failed();return json({url:portal.url,test_mode:true});
 }
 if(!paymentReady(env))throw failed();
 await assertAccountActive(env.DB,user.id);
 if(!user.adult_confirmed_at||user.consent_version!==CONSENT_VERSION)throw new DomainError('CONSENT_REQUIRED','Complete account setup before subscribing.',403);
 exactKeys(data,['request_id','plan']);const plan=data.plan??'standard';if(!Object.hasOwn(aiPlans,plan))throw new DomainError('INVALID_PLAN','Choose Standard or Plus.',400);const priceId=planPrice(env,plan);if(!/^price_[A-Za-z0-9]+$/.test(priceId||''))throw failed();if(typeof data.request_id!=='string'||!/^[a-f0-9-]{36}$/i.test(data.request_id))throw new DomainError('INVALID_REQUEST','Use a new request identifier.',400);
 const customer=await customerFor(env,user.id,fetcher);
 const subscriptions=await stripe(env,'subscriptions?customer='+encodeURIComponent(customer)+'&status=all&limit=100',null,null,fetcher);
 if(subscriptions.has_more||!Array.isArray(subscriptions.data)||subscriptions.data.some(s=>!['canceled','incomplete_expired'].includes(s.status)))throw new DomainError('SUBSCRIPTION_EXISTS','Manage your existing subscription in billing.',409);
 const price=await stripe(env,'prices/'+priceId,null,null,fetcher);
 if(!price.active||!fixedMonthlyPrice(price,priceId,aiPlans[plan].amount))throw failed();
 const previous=await env.DB.prepare('SELECT request_key,expires_at,plan_code FROM payment_checkouts WHERE user_id=?').bind(user.id).first();
 if(previous&&previous.expires_at>Math.floor(Date.now()/1000)&&previous.plan_code!==plan){
  const completed=await stripe(env,'checkout/sessions?customer='+encodeURIComponent(customer)+'&status=complete&limit=100',null,null,fetcher);
  if(completed.data?.some(s=>s.livemode===false&&s.status==='complete'&&s.mode==='subscription'&&idOf(s.customer)===customer&&s.expires_at===previous.expires_at))await env.DB.prepare('DELETE FROM payment_checkouts WHERE user_id=? AND request_key=? AND expires_at=?').bind(user.id,previous.request_key,previous.expires_at).run();
 }
 await env.DB.prepare('INSERT INTO payment_checkouts(user_id,request_key,expires_at,plan_code) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET request_key=excluded.request_key,expires_at=excluded.expires_at,plan_code=excluded.plan_code WHERE payment_checkouts.expires_at<=?').bind(user.id,crypto.randomUUID(),Math.floor(Date.now()/1000)+3600,plan,Math.floor(Date.now()/1000)).run();
 const checkout=await env.DB.prepare('SELECT request_key,expires_at,plan_code FROM payment_checkouts WHERE user_id=?').bind(user.id).first();
 if(checkout.plan_code!==plan)throw new DomainError('CHECKOUT_PENDING','An earlier checkout is still open for another plan. Finish it or wait for it to expire before choosing another plan.',409);
 const session=await stripe(env,'checkout/sessions',{mode:'subscription',customer,expires_at:String(checkout.expires_at),'line_items[0][price]':priceId,'line_items[0][quantity]':'1',client_reference_id:user.id,'subscription_data[metadata][fitrooted_user_id]':user.id,success_url:env.SITE_URL+'/checkout/return',cancel_url:env.SITE_URL+'/pricing','payment_method_types[0]':'card'},'fitrooted-test-checkout-'+user.id+'-'+checkout.request_key,fetcher);
 if(session.livemode!==false||!session.url||new URL(session.url).origin!=='https://checkout.stripe.com')throw failed();
 try{await assertAccountActive(env.DB,user.id);}catch(error){if(identifier(session.id,'cs'))await stripe(env,'checkout/sessions/'+session.id+'/expire',{},'fitrooted-frozen-'+session.id,fetcher);throw error;}
 return json({url:session.url,test_mode:true});
 }catch(error){if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message},error.status);return json({code:'PAYMENT_UNAVAILABLE',message:'Billing could not be completed. Please try again later.'},503);}
}


