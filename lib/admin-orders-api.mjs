import {authReady} from './google-auth.mjs';
import {sessionFor,rateLimit} from './member-store.mjs';
import {DomainError,exactKeys} from './member-domain.mjs';
import {isEditorialAdmin} from './editorial-store.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
import {processPdfRefund,requestAccountDeletion} from './account-deletion.mjs';
import {processSubscriptionRefund} from './billing-requests.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function handleOrderAdmin(request,env,deps={}){
 try{
  const path=new URL(request.url).pathname;
  if(!['/api/order-admin','/api/order-admin/process'].includes(path))return json({code:'NOT_FOUND'},404);
  if(request.method!==(path.endsWith('/process')?'POST':'GET'))return new Response(null,{status:405});
  if(!authReady(env))throw new DomainError('AUTH_UNAVAILABLE','Sign-in is unavailable.',503);
  const user=await sessionFor(env.DB,request);if(!user||!isEditorialAdmin(env,user.email))throw new DomainError('NOT_FOUND','Page not found.',404);
  if(request.method==='GET')return json({csrf:user.csrf,orders:(await env.DB.prepare('SELECT id,sku,status,amount_cents,currency,created_at FROM pdf_orders ORDER BY created_at DESC LIMIT 100').bind().all()).results,pdf_requests:(await env.DB.prepare('SELECT id,order_id,kind,status,provider_ref,created_at FROM pdf_refund_requests ORDER BY created_at DESC LIMIT 100').bind().all()).results,billing_requests:(await env.DB.prepare('SELECT id,subscription_id,kind,status,provider_ref,created_at FROM billing_requests ORDER BY created_at DESC LIMIT 100').bind().all()).results,deletions:(await env.DB.prepare('SELECT id,status,phase,attempts,last_code,created_at,updated_at FROM account_deletion_requests ORDER BY created_at DESC LIMIT 100').bind().all()).results});
  checkWriteOrigin(request);if(request.headers.get('x-csrf-token')!==user.csrf)throw new DomainError('CSRF_REJECTED','Reload and try again.',403);await rateLimit(env.DB,'order-admin:'+user.id,6);
  const data=await readBoundedJson(request);exactKeys(data,['id','kind','confirm']);if(typeof data.id!=='string'||!['pdf','subscription','deletion'].includes(data.kind)||data.confirm!==true)throw new DomainError('INVALID_REQUEST','Confirm a listed request.');
  if(data.kind==='pdf')return json(await processPdfRefund(env,data.id,deps));
  if(data.kind==='subscription')return json(await processSubscriptionRefund(env,data.id,deps));
  const row=await env.DB.prepare('SELECT user_id,status FROM account_deletion_requests WHERE id=?').bind(data.id).first();if(!row)throw new DomainError('NOT_FOUND','Request not found.',404);if(row.status==='completed')return json({status:'completed'});
  return json(await requestAccountDeletion(env,row.user_id,deps));
 }catch(error){if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message},error.status);return json({code:'SERVICE_UNAVAILABLE',message:'The request was not confirmed. It remains available to review or retry.'},503);}
}
