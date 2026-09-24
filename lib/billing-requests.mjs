import {stripe} from './payments.mjs';
import {DomainError,exactKeys} from './member-domain.mjs';
import {authReady} from './google-auth.mjs';
import {sessionFor,rateLimit,stamp} from './member-store.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const idOf=v=>typeof v==='string'?v:v?.id;
export async function handleBillingRequests(request,env){
 try{
  if(new URL(request.url).pathname!=='/api/billing/requests')return json({code:'NOT_FOUND'},404);
  if(!['GET','POST'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, POST'}});
  if(!authReady(env))throw new DomainError('AUTH_UNAVAILABLE','Sign-in is not available.',503);
  const user=await sessionFor(env.DB,request);if(!user)throw new DomainError('AUTH_REQUIRED','Sign in to view billing requests.',401);
  if(request.method==='GET')return json({subscriptions:(await env.DB.prepare('SELECT id,status,current_period_start,current_period_end,cancel_at_period_end FROM subscriptions WHERE user_id=? ORDER BY current_period_start DESC LIMIT 100').bind(user.id).all()).results,requests:(await env.DB.prepare('SELECT id,subscription_id,period_start,kind,status,created_at,updated_at,provider_ref FROM billing_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(user.id).all()).results});
  checkWriteOrigin(request);if(request.headers.get('x-csrf-token')!==user.csrf)throw new DomainError('CSRF_REJECTED','Reload this page before continuing.',403);await rateLimit(env.DB,'billing-request:'+user.id,6);
  const data=await readBoundedJson(request);exactKeys(data,['subscription_id','kind']);if(!['refund','withdrawal'].includes(data.kind)||!/^sub_[A-Za-z0-9]+$/.test(data.subscription_id||''))throw new DomainError('INVALID_REQUEST','Choose a subscription and request type.');
  const sub=await env.DB.prepare('SELECT * FROM subscriptions WHERE id=? AND user_id=?').bind(data.subscription_id,user.id).first();if(!sub)throw new DomainError('NOT_FOUND','Subscription not found.',404);
  if(!sub.current_period_start)throw new DomainError('NO_PERIOD','There is no recorded billing period. Contact support.',409);
  await env.DB.prepare('INSERT OR IGNORE INTO billing_requests(id,user_id,subscription_id,customer_id,period_start,kind,status,created_at,updated_at) VALUES(?,?,?,?,?,?,\'received\',?,?)').bind(crypto.randomUUID(),user.id,sub.id,sub.customer_id,sub.current_period_start,data.kind,stamp(),stamp()).run();
  const row=await env.DB.prepare('SELECT id,kind,status,created_at FROM billing_requests WHERE subscription_id=? AND period_start=? AND kind=?').bind(sub.id,sub.current_period_start,data.kind).first();
  return json({request:row,message:'Request received, not a completed refund. It does not cancel renewal. Save this reference; contact hello@fitrooted.com for help or an earlier billing period. No confirmation email is sent by this test flow.'});
 }catch(error){if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message},error.status);return json({code:'SERVICE_UNAVAILABLE',message:'Billing requests could not be loaded. Please try again.'},503);}
}
// Operator-only helper; call after admin authentication. Current-period direct
// card invoices only. Ambiguous/multiple payments require manual review.
export async function processSubscriptionRefund(env,requestId,deps={}){
 const row=await env.DB.prepare('SELECT * FROM billing_requests WHERE id=?').bind(requestId).first();if(!row)throw new DomainError('NOT_FOUND','Request not found.',404);if(row.status==='completed')return row;
 if(!/^sk_test_/.test(env.STRIPE_SECRET_KEY||''))throw new DomainError('REFUND_UNAVAILABLE','Refund processing is temporarily unavailable.',503);
 const fetcher=deps.fetch||fetch;
 let paymentIntent=row.payment_intent_id;
 if(!paymentIntent){
  const sub=await stripe(env,'subscriptions/'+row.subscription_id+'?expand[]=latest_invoice.payments',null,null,fetcher);
  const invoice=sub.latest_invoice,item=sub.items?.data?.[0],payments=invoice?.payments;
  const owner={customer_id:row.customer_id};
  if(!owner||sub.id!==row.subscription_id||idOf(sub.customer)!==owner.customer_id||item?.current_period_start!==row.period_start||invoice?.status!=='paid'||invoice.livemode!==false||payments?.has_more||payments?.data?.length!==1)throw new DomainError('MANUAL_REVIEW_REQUIRED','The original paid period needs manual review; do not refund a different renewal.',409);
  const payment=payments.data[0];paymentIntent=idOf(payment.payment?.payment_intent);
  if(payment.status!=='paid'||payment.livemode!==false||payment.payment?.type!=='payment_intent'||!/^pi_[A-Za-z0-9]+$/.test(paymentIntent||''))throw new DomainError('MANUAL_REVIEW_REQUIRED','A single card payment could not be verified.',409);
  await env.DB.prepare('UPDATE billing_requests SET invoice_id=?,payment_intent_id=?,updated_at=? WHERE id=?').bind(invoice.id,paymentIntent,stamp(),row.id).run();
 }
 const refund=row.provider_ref?await stripe(env,'refunds/'+row.provider_ref,null,null,fetcher):await stripe(env,'refunds',{payment_intent:paymentIntent},'fitrooted-subscription-refund-'+row.subscription_id+'-'+row.period_start,fetcher);
 if(!/^re_[A-Za-z0-9]+$/.test(refund.id||'')||idOf(refund.payment_intent)!==paymentIntent)throw new DomainError('REFUND_UNAVAILABLE','Refund ownership could not be verified.',503);
 const complete=refund.status==='succeeded';
 const batch=[env.DB.prepare('UPDATE billing_requests SET status=?,provider_ref=?,updated_at=? WHERE id=?').bind(complete?'completed':'processing',refund.id,stamp(),row.id)];
 if(complete)batch.push(env.DB.prepare('INSERT OR IGNORE INTO subscription_refund_periods(subscription_id,period_start,created_at) VALUES(?,?,?)').bind(row.subscription_id,row.period_start,stamp()),env.DB.prepare('UPDATE subscriptions SET paid=0,updated_at=? WHERE id=? AND current_period_start=?').bind(stamp(),row.subscription_id,row.period_start));
 await env.DB.batch(batch);return {id:row.id,status:complete?'completed':'processing',provider_ref:refund.id};
}
