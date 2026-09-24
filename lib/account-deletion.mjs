import {DomainError} from './member-domain.mjs';
import {stripe} from './payments.mjs';
import {stamp} from './member-store.mjs';

export async function exportCommerce(db,userId){
 return {billing_requests:(await db.prepare('SELECT id,subscription_id,period_start,kind,status,created_at,updated_at,provider_ref FROM billing_requests WHERE user_id=?').bind(userId).all()).results,orders:(await db.prepare('SELECT id,sku,product_version,status,amount_cents,currency,delivery_requested_at,terms_version,created_at FROM pdf_orders WHERE user_id=? ORDER BY created_at').bind(userId).all()).results,refund_requests:(await db.prepare('SELECT r.id,r.order_id,r.kind,r.status,r.created_at,r.updated_at,r.provider_ref FROM pdf_refund_requests r JOIN pdf_orders o ON o.id=r.order_id WHERE o.user_id=?').bind(userId).all()).results,subscriptions:(await db.prepare('SELECT id,status,current_period_start,current_period_end,cancel_at_period_end,updated_at FROM subscriptions WHERE user_id=?').bind(userId).all()).results,deletion_request:await db.prepare('SELECT id,status,phase,last_code,created_at,updated_at FROM account_deletion_requests WHERE user_id=?').bind(userId).first()};
}
export async function retryPendingDeletions(env,deps={}){
 const rows=(await env.DB.prepare("SELECT id,user_id,attempts,updated_at FROM account_deletion_requests WHERE status IN ('pending','retry') AND user_id IS NOT NULL ORDER BY updated_at LIMIT 10").bind().all()).results;
 const results=[];
 for(const row of rows){const delay=Math.min(21600000,60000*2**Math.min(row.attempts,8));if(Date.now()-Date.parse(row.updated_at)<delay)continue;try{const result=await requestAccountDeletion(env,row.user_id,deps);results.push({id:row.id,status:result.status});}catch{results.push({id:row.id,status:'retry'});}}
 return {checked:rows.length,processed:results};
}
export async function requestAccountDeletion(env,userId,deps={}){
 const db=env.DB,fetcher=deps.fetch||fetch;
 await db.batch([db.prepare("INSERT OR IGNORE INTO account_deletion_requests(id,user_id,status,phase,created_at,updated_at) VALUES(?,?,'pending','freeze',?,?)").bind(crypto.randomUUID(),userId,stamp(),stamp()),db.prepare('UPDATE users SET ai_consent_at=NULL WHERE id=?').bind(userId),db.prepare("UPDATE ai_requests SET status='failed',code='ACCOUNT_DELETION_PENDING' WHERE user_id=? AND status='pending'").bind(userId)]);
 const request=await db.prepare('SELECT * FROM account_deletion_requests WHERE user_id=?').bind(userId).first();
 if(!request)throw new DomainError('DELETION_UNAVAILABLE','Could not record the deletion request.',503);
 await db.prepare("UPDATE account_deletion_requests SET attempts=attempts+1,status='pending',phase='cancel_billing',updated_at=? WHERE id=?").bind(stamp(),request.id).run();
 try{
  const customer=await db.prepare('SELECT customer_id FROM payment_customers WHERE user_id=?').bind(userId).first();
  if(!customer){const subscription=await db.prepare("SELECT id FROM subscriptions WHERE user_id=? AND status NOT IN ('canceled','incomplete_expired') LIMIT 1").bind(userId).first();const pending=await db.prepare('SELECT request_key FROM payment_checkouts WHERE user_id=? AND expires_at>?').bind(userId,Math.floor(Date.now()/1000)).first();const pdfPending=await db.prepare("SELECT id FROM pdf_orders WHERE user_id=? AND status='pending' AND expires_at>? LIMIT 1").bind(userId,Math.floor(Date.now()/1000)).first();if(subscription||pending||pdfPending)throw new DomainError('BILLING_MAPPING_REVIEW_REQUIRED','Active billing has no customer mapping. The account remains frozen for an operator check.',503);}
  if(customer){
   if(!/^sk_test_/.test(env.STRIPE_SECRET_KEY||''))throw new DomainError('BILLING_CONFIGURATION_REQUIRED','Billing cancellation needs an operator check. Your account remains frozen.',503);
   // Expire outstanding checkout links before checking subscriptions. Never delete
   // the local billing mapping while a hosted checkout could still accept money.
   const checkouts=await stripe(env,'checkout/sessions?customer='+encodeURIComponent(customer.customer_id)+'&limit=100',null,null,fetcher);
   if(!Array.isArray(checkouts.data)||checkouts.has_more)throw new DomainError('BILLING_REVIEW_REQUIRED','The billing history needs an operator check.',503);
   for(const checkout of checkouts.data){if(checkout.status==='open'){const closed=await stripe(env,'checkout/sessions/'+checkout.id+'/expire',{},'fitrooted-delete-checkout-'+request.id+'-'+checkout.id,fetcher);if(closed.status!=='expired')throw new DomainError('CHECKOUT_CANCELLATION_PENDING','Checkout cancellation has not been confirmed.',503);}}
   const subs=await stripe(env,'subscriptions?customer='+encodeURIComponent(customer.customer_id)+'&status=all&limit=100',null,null,fetcher);
   if(!Array.isArray(subs.data)||subs.has_more)throw new DomainError('BILLING_REVIEW_REQUIRED','The billing history needs an operator check.',503);
   for(const sub of subs.data){
    if(['canceled','incomplete_expired'].includes(sub.status))continue;
    const canceled=await stripe(env,'subscriptions/'+sub.id,{cancel_at_period_end:'true'},'fitrooted-delete-renewal-'+request.id+'-'+sub.id,fetcher);
    if(canceled.id!==sub.id||canceled.cancel_at_period_end!==true)throw new DomainError('CANCELLATION_PENDING','Stopping renewal has not been confirmed.',503);
   }
  }
  await db.batch([db.prepare("UPDATE account_deletion_requests SET status='completed',phase='local_deleted',last_code=NULL,updated_at=? WHERE id=?").bind(stamp(),request.id),db.prepare('DELETE FROM users WHERE id=?').bind(userId)]);
  return {deleted:true,request_id:request.id,status:'completed',message:'Account data was deleted and any configured renewal was stopped. Minimal order records remain for financial handling. This does not itself issue a refund or erase provider records.'};
 }catch(error){
  const code=error instanceof DomainError?error.code:'PROVIDER_UNAVAILABLE';
  await db.prepare("UPDATE account_deletion_requests SET status='retry',last_code=?,updated_at=? WHERE id=?").bind(code,stamp(),request.id).run();
  return {deleted:false,request_id:request.id,status:'retry',code,message:'Deletion was recorded but billing cancellation is not yet confirmed. Your account is frozen for new AI and purchases. You can retry, export data or contact support with this reference. No deletion success is claimed.'};
 }
}

// Called only after the administrative route has verified operator authorization.
// Both types are requests until Stripe itself reports refund success.
export async function processPdfRefund(env,requestId,deps={}){
 const row=await env.DB.prepare('SELECT r.*,o.payment_intent_id,o.status AS order_status FROM pdf_refund_requests r JOIN pdf_orders o ON o.id=r.order_id WHERE r.id=?').bind(requestId).first();
 if(!row)throw new DomainError('NOT_FOUND','Request not found.',404);
 if(row.status==='completed')return {id:row.id,status:row.status,provider_ref:row.provider_ref};
 if(!/^sk_test_/.test(env.STRIPE_SECRET_KEY||'')||!row.payment_intent_id)throw new DomainError('REFUND_UNAVAILABLE','Refund processing is temporarily unavailable.',503);
 const refund=row.provider_ref?await stripe(env,'refunds/'+row.provider_ref,null,null,deps.fetch||fetch):await stripe(env,'refunds',{payment_intent:row.payment_intent_id},'fitrooted-pdf-refund-'+row.order_id,deps.fetch||fetch);
 if(!/^re_[A-Za-z0-9]+$/.test(refund.id||'')||refund.payment_intent!==row.payment_intent_id)throw new DomainError('REFUND_UNAVAILABLE','Refund ownership could not be checked.',503);
 const completed=refund.status==='succeeded';
 const changes=[env.DB.prepare('UPDATE pdf_refund_requests SET status=?,provider_ref=?,updated_at=? WHERE id=?').bind(completed?'completed':'processing',refund.id,stamp(),row.id)];
 if(completed)changes.push(env.DB.prepare('INSERT OR IGNORE INTO pdf_revocations(payment_intent_id,created_at) VALUES(?,?)').bind(row.payment_intent_id,stamp()),env.DB.prepare("UPDATE pdf_orders SET status='refunded',updated_at=? WHERE id=?").bind(stamp(),row.order_id));
 await env.DB.batch(changes);return {id:row.id,status:completed?'completed':'processing',provider_ref:refund.id};
}

