import {DomainError,CONSENT_VERSION,exactKeys} from './member-domain.mjs';
import {authReady} from './google-auth.mjs';
import {sessionFor,rateLimit,stamp} from './member-store.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
import {stripe,customerFor,verifyEvent} from './payments.mjs';
import {starterProduct} from './starter-product.mjs';
import {starterPdfBase64} from './starter-pdf-private.mjs';
import {kitFileBase64} from './kit-files-private.mjs';
import {additionalKitFileBase64} from './additional-kit-files-private.mjs';
import {assertAccountActive} from './account-freeze.mjs';
import {catalogProduct,commerceSources,flagshipKit,freeStarterPack,publicProducts} from './commerce-catalog.mjs';

const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const webhookSecret=env=>env.STRIPE_PDF_WEBHOOK_SECRET||env.STRIPE_WEBHOOK_SECRET||'';
const configured=env=>!!env.DB&&/^sk_test_/.test(env.STRIPE_SECRET_KEY||'')&&env.STRIPE_LIVE_ENABLED!=='true'&&/^whsec_/.test(webhookSecret(env));
export const pdfPaymentReady=env=>configured(env)&&env.STRIPE_PDF_TEST_ENABLED==='true'&&authReady(env)&&typeof env.DOWNLOAD_SIGNING_SECRET==='string'&&env.DOWNLOAD_SIGNING_SECRET.length>=32;
const unavailable=()=>new DomainError('PDF_UNAVAILABLE','The guide checkout is not available yet. You can read the free sample.',503);
const nowSeconds=()=>Math.floor(Date.now()/1000);
const idOf=value=>typeof value==='string'?value:value?.id;
const safeId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value);
const legacyProduct=catalogProduct(starterProduct.sku);
const productForSku=sku=>catalogProduct(sku);
const purchasableProduct=value=>{
 const product=catalogProduct(value);
 if(!product||!['kit','toolkit'].includes(product.kind)||!['public','preview'].includes(product.visibility)||!['published','content_ready'].includes(product.status)||!Number.isInteger(product.amountCents)||product.amountCents<=0)return null;
 if(!product.files?.length||product.files.some(file=>file.deliveryStatus!=='ready'||!file.filename))return null;
 return product;
};
const productDeliveryReady=(env,product)=>product.files.every(file=>file.storage!=='r2'||!!env.PRIVATE_KITS);
const privateFile=file=>kitFileBase64[file.filename]||additionalKitFileBase64[file.filename];
const publicFile=file=>({id:file.id,role:file.role,title:file.title,format:file.format,pages:file.pages,filename:file.filename});
const orderView=row=>{const product=catalogProduct(row.product_id)||productForSku(row.sku);return {id:row.id,sku:row.sku,product_id:product?.id||null,title:row.product_title||product?.title||'Unavailable product',summary:product?.summary||'',version:row.product_version,status:row.status,amount_cents:row.amount_cents,currency:row.currency,created_at:row.created_at,download_available:row.status==='paid'&&!!product,files:(product?.files||[]).filter(file=>file.deliveryStatus==='ready').map(publicFile),sections:(product?.sections||[]).map(section=>({id:section.id,title:section.title,purpose:section.purpose}))};};

export async function syncCommerceEntitlement(db,row){
 if(!row.user_id)return;
 const product=productForSku(row.sku);if(!product)return;
 await db.prepare('INSERT OR IGNORE INTO commerce_order_items(order_id,line_number,product_id,product_version,amount_cents) VALUES(?,1,?,?,?)').bind(row.id,product.id,row.product_version,row.amount_cents).run();
 if(row.status==='paid')await db.prepare("INSERT INTO commerce_entitlements(id,user_id,product_id,product_version,source_order_id,status,granted_at,revoked_at) VALUES(?,?,?,?,?,'active',?,NULL) ON CONFLICT(user_id,product_id,product_version,source_order_id) DO UPDATE SET status='active',revoked_at=NULL").bind('purchase-'+row.id,row.user_id,product.id,row.product_version,row.id,row.updated_at||row.created_at).run();
 if(row.status==='refunded')await db.prepare("UPDATE commerce_entitlements SET status='revoked',revoked_at=? WHERE source_order_id=? AND user_id=?").bind(row.updated_at||stamp(),row.id,row.user_id).run();
}

async function hmac(secret,text){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');}
export async function signPdfDownload(secret,userId,orderId,fileId,expires){return `${expires}.${await hmac(secret,`fitrooted-file-v2:${userId}:${orderId}:${fileId}:${expires}`)}`;}
export async function verifyPdfDownload(secret,userId,orderId,fileId,token,now=nowSeconds()){
 if(typeof token!=='string'||!/^\d{10}\.[a-f0-9]{64}$/.test(token))return false;
 const expires=Number(token.split('.')[0]);if(expires<=now||expires>now+300)return false;
 const expected=await signPdfDownload(secret,userId,orderId,fileId,expires);let different=0;for(let i=0;i<expected.length;i++)different|=expected.charCodeAt(i)^token.charCodeAt(i);return different===0;
}
async function syncCheckout(env,row,fetcher){
 if(!row.checkout_id||row.status==='refunded')return row;
 const session=await stripe(env,`checkout/sessions/${row.checkout_id}?expand[]=line_items&expand[]=payment_intent.latest_charge`,null,null,fetcher);
 const lines=session.line_items,price=lines?.data?.[0]?.price,intent=session.payment_intent,charge=intent?.latest_charge;
 const product=productForSku(row.sku);if(!product)throw unavailable();
 const productMetadataMatches=session.metadata?.fitrooted_product_id===product.id||(product.id===legacyProduct.id&&!session.metadata?.fitrooted_product_id);
 const matches=session.id===row.checkout_id&&session.livemode===false&&session.mode==='payment'&&idOf(session.customer)===row.customer_id&&session.client_reference_id===row.user_id&&session.metadata?.fitrooted_order_id===row.id&&productMetadataMatches&&lines?.data?.length===1&&!lines.has_more&&lines.data[0].quantity===1&&price?.livemode===false&&price.currency===product.currency&&price.unit_amount===product.amountCents&&!price.recurring&&session.amount_total===product.amountCents&&row.amount_cents===product.amountCents&&session.currency===row.currency;
 if(!matches)throw unavailable();
 let status=row.status;
 if(session.status==='expired')status='expired';
 if(session.payment_status==='paid'&&intent?.status==='succeeded'&&intent.livemode===false&&charge&&charge.livemode===false){status=charge.refunded===true||charge.amount_refunded>=charge.amount?'refunded':'paid';}
 // Revocation is sticky: a stale paid event may never restore refunded rights.
 await env.DB.prepare("UPDATE pdf_orders SET status=CASE WHEN EXISTS(SELECT 1 FROM pdf_revocations WHERE payment_intent_id=?) THEN 'refunded' ELSE ? END,payment_intent_id=COALESCE(?,payment_intent_id),updated_at=? WHERE id=? AND status!='refunded'").bind(idOf(intent)||'',status,idOf(intent)||null,stamp(),row.id).run();
 const updated=await env.DB.prepare('SELECT * FROM pdf_orders WHERE id=?').bind(row.id).first();await syncCommerceEntitlement(env.DB,updated);return updated;
}
export async function processPdfEvent(event,env,fetcher){
 if(await env.DB.prepare('SELECT id FROM pdf_events WHERE id=?').bind(event.id).first())return;
 const object=event.data.object;
 if(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.expired'].includes(event.type)&&object.mode==='payment'){
  const row=await env.DB.prepare('SELECT * FROM pdf_orders WHERE checkout_id=?').bind(object.id).first();
  if(row)await syncCheckout(env,row,fetcher);
 }else if(event.type==='charge.refunded'&&object.refunded===true&&object.amount_refunded>=object.amount){
  const intent=idOf(object.payment_intent);
  if(safeId(intent)){await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO pdf_revocations(payment_intent_id,created_at) VALUES(?,?)').bind(intent,stamp()),env.DB.prepare("UPDATE pdf_orders SET status='refunded',updated_at=? WHERE payment_intent_id=?").bind(stamp(),intent)]);const row=await env.DB.prepare('SELECT * FROM pdf_orders WHERE payment_intent_id=?').bind(intent).first();if(row)await syncCommerceEntitlement(env.DB,row);}
 }else if(['charge.dispute.created','charge.dispute.funds_withdrawn'].includes(event.type)){
  const intent=idOf(object.payment_intent);
  if(safeId(intent)){await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO pdf_revocations(payment_intent_id,created_at) VALUES(?,?)').bind(intent,stamp()),env.DB.prepare("UPDATE pdf_orders SET status='refunded',updated_at=? WHERE payment_intent_id=?").bind(stamp(),intent)]);const row=await env.DB.prepare('SELECT * FROM pdf_orders WHERE payment_intent_id=?').bind(intent).first();if(row)await syncCommerceEntitlement(env.DB,row);}
 }
 await env.DB.prepare('INSERT OR IGNORE INTO pdf_events(id,type,processed_at) VALUES(?,?,?)').bind(event.id,event.type,stamp()).run();
}
export async function handlePdfCommerce(request,env,deps={}){
 const url=new URL(request.url),path=url.pathname,fetcher=deps.fetch||fetch;
 try{
  if(path==='/api/commerce/catalog'&&request.method==='GET')return json({products:publicProducts(),sources:commerceSources,free_pack:freeStarterPack,test_mode:true});
  if(path==='/api/commerce/product'&&request.method==='GET'){
   const product=purchasableProduct(url.searchParams.get('id')||flagshipKit.id);
   if(!product)return json({code:'PRODUCT_NOT_FOUND',message:'This product is not available.'},404);
   return json({product,free_pack:freeStarterPack,checkout_ready:pdfPaymentReady(env)&&productDeliveryReady(env,product),test_mode:true});
  }
  if(path==='/api/commerce/webhook'){
   if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}});
   if(!configured(env))throw unavailable();
   const event=await verifyEvent(request,webhookSecret(env),Date.now());await processPdfEvent(event,env,fetcher);return json({received:true});
  }
  if(!authReady(env))throw new DomainError('AUTH_UNAVAILABLE','Sign-in is not available yet.',503);
  const user=await sessionFor(env.DB,request);if(!user)throw new DomainError('AUTH_REQUIRED','Sign in to view your orders.',401);
  if(request.method==='POST'){checkWriteOrigin(request);if(request.headers.get('x-csrf-token')!==user.csrf)throw new DomainError('CSRF_REJECTED','Reload before trying again.',403);await rateLimit(env.DB,'pdf:'+user.id,12);}
  if(path==='/api/commerce/orders'&&request.method==='GET'){
   const rows=await env.DB.prepare('SELECT o.*,i.product_id,p.title product_title FROM pdf_orders o LEFT JOIN commerce_order_items i ON i.order_id=o.id AND i.line_number=1 LEFT JOIN commerce_products p ON p.id=i.product_id WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 100').bind(user.id).all();
   const entitlements=await env.DB.prepare("SELECT e.product_id,p.title,e.product_version,e.status,e.granted_at,e.revoked_at,e.source_order_id FROM commerce_entitlements e JOIN commerce_products p ON p.id=e.product_id WHERE e.user_id=? ORDER BY e.granted_at DESC LIMIT 100").bind(user.id).all();
   const requests=await env.DB.prepare('SELECT r.id,r.order_id,r.kind,r.status,r.created_at FROM pdf_refund_requests r JOIN pdf_orders o ON o.id=r.order_id WHERE o.user_id=? ORDER BY r.created_at DESC LIMIT 100').bind(user.id).all();
   return json({orders:rows.results.map(orderView),entitlements:entitlements.results,requests:requests.results,test_mode:true});
  }
  if(path==='/api/commerce/checkout'&&request.method==='POST'){
   if(!pdfPaymentReady(env))throw unavailable();
   await assertAccountActive(env.DB,user.id);
   if(!user.adult_confirmed_at||user.consent_version!==CONSENT_VERSION)throw new DomainError('CONSENT_REQUIRED','Complete account setup first.',403);
   const data=await readBoundedJson(request);exactKeys(data,['request_id','immediate_delivery','product_id']);
   const product=purchasableProduct(data.product_id);
   if(!/^[a-f0-9-]{36}$/i.test(data.request_id||'')||data.immediate_delivery!==true||!product)throw new DomainError('INVALID_REQUEST','Choose an available product and confirm immediate digital delivery before continuing.',400);
   if(!productDeliveryReady(env,product))throw unavailable();
   const paid=await env.DB.prepare("SELECT id FROM pdf_orders WHERE user_id=? AND sku=? AND status='paid'").bind(user.id,product.sku).first();if(paid)throw new DomainError('ALREADY_OWNED','This product is already in My library.',409);
   const customer=await customerFor(env,user.id,fetcher),seconds=nowSeconds();
   await env.DB.prepare("UPDATE pdf_orders SET status='expired',updated_at=? WHERE user_id=? AND status='pending' AND expires_at<=?").bind(stamp(),user.id,seconds).run();
   await env.DB.prepare("INSERT OR IGNORE INTO pdf_orders(id,user_id,sku,product_version,status,customer_id,amount_cents,currency,expires_at,delivery_requested_at,terms_version,created_at,updated_at) VALUES(?,?,?,?,'pending',?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),user.id,product.sku,product.version,customer,product.amountCents,product.currency,seconds+3600,stamp(),'kit-test-2026-09-21',stamp(),stamp()).run();
   const row=await env.DB.prepare("SELECT * FROM pdf_orders WHERE user_id=? AND sku=? AND status='pending'").bind(user.id,product.sku).first();if(!row)throw unavailable();await syncCommerceEntitlement(env.DB,row);
   const session=await stripe(env,'checkout/sessions',{mode:'payment',customer,expires_at:String(row.expires_at),client_reference_id:user.id,'metadata[fitrooted_order_id]':row.id,'metadata[fitrooted_product_id]':product.id,'payment_intent_data[metadata][fitrooted_order_id]':row.id,'payment_intent_data[metadata][fitrooted_product_id]':product.id,'line_items[0][price_data][currency]':product.currency,'line_items[0][price_data][unit_amount]':String(product.amountCents),'line_items[0][price_data][product_data][name]':product.title,'line_items[0][price_data][product_data][description]':product.summary,'line_items[0][price_data][product_data][metadata][fitrooted_product_id]':product.id,'line_items[0][quantity]':'1','payment_method_types[0]':'card',success_url:env.SITE_URL+'/account/downloads?checkout=returned&product='+encodeURIComponent(product.id),cancel_url:env.SITE_URL+'/guides/'+encodeURIComponent(product.slug)+'?checkout=cancelled'},'fitrooted-kit-test-'+row.id,fetcher);
   if(session.livemode!==false||!safeId(session.id)||!session.url||new URL(session.url).origin!=='https://checkout.stripe.com')throw unavailable();
   try{await assertAccountActive(env.DB,user.id);}catch(error){await stripe(env,'checkout/sessions/'+session.id+'/expire',{},'fitrooted-pdf-frozen-'+session.id,fetcher);throw error;}
   await env.DB.prepare('UPDATE pdf_orders SET checkout_id=?,updated_at=? WHERE id=?').bind(session.id,stamp(),row.id).run();return json({url:session.url,test_mode:true,order_id:row.id});
  }
  const match=path.match(/^\/api\/commerce\/orders\/([A-Za-z0-9_-]+)\/(refresh|download-link|download|refund-request|withdrawal)$/);
  if(!match)return json({code:'NOT_FOUND'},404);
  const [,orderId,action]=match;
  let row=await env.DB.prepare('SELECT * FROM pdf_orders WHERE id=? AND user_id=?').bind(orderId,user.id).first();if(!row)return json({code:'NOT_FOUND'},404);
  if(action==='download'&&request.method==='GET'){
   if(!env.DOWNLOAD_SIGNING_SECRET||row.status!=='paid')throw new DomainError('DOWNLOAD_UNAVAILABLE','No active download entitlement.',403);
   const product=productForSku(row.sku),fileId=url.searchParams.get('file_id'),file=product?.files.find(item=>item.id===fileId&&item.deliveryStatus==='ready');
   if(!file)throw new DomainError('FILE_NOT_FOUND','This file is not part of the purchased product version.',404);
   if(!await verifyPdfDownload(env.DOWNLOAD_SIGNING_SECRET,user.id,row.id,file.id,url.searchParams.get('token')))throw new DomainError('LINK_EXPIRED','This link has expired. Request a new link in My library; do not repurchase.',410);
   if(row.product_version!==product.version)throw new DomainError('VERSION_UNAVAILABLE','Contact support for this file version.',503);
   const type=file.format==='XLSX'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/pdf';
   const headers={'Content-Type':type,'Content-Disposition':`attachment; filename="${file.filename}"`,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
   if(file.storage==='r2'){
    if(!env.PRIVATE_KITS)throw unavailable();
    const object=await env.PRIVATE_KITS.get(file.r2Key);
    if(!object?.body||object.size!==file.bytes)throw unavailable();
    return new Response(object.body,{headers:{...headers,'Content-Length':String(object.size)}});
   }
   const encoded=product.id===legacyProduct.id?starterPdfBase64:privateFile(file);if(!encoded)throw unavailable();
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   return new Response(bytes,{headers});
  }
  if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:action==='download'?'GET':'POST'}});
  const data=await readBoundedJson(request);exactKeys(data,action==='download-link'?['file_id']:[]);
  if(action==='refresh'){if(!configured(env))throw unavailable();row=await syncCheckout(env,row,fetcher);return json({order:orderView(row)});}
  if(action==='download-link'){
   if(row.status!=='paid')throw new DomainError('DOWNLOAD_UNAVAILABLE','Your payment has not been confirmed or access was revoked.',403);
   if((env.DOWNLOAD_SIGNING_SECRET||'').length<32)throw unavailable();
   const product=productForSku(row.sku),file=product?.files.find(item=>item.id===data.file_id&&item.deliveryStatus==='ready');if(!file)throw new DomainError('FILE_NOT_FOUND','This file is not part of the purchased product version.',404);
   const expires=nowSeconds()+300,token=await signPdfDownload(env.DOWNLOAD_SIGNING_SECRET,user.id,row.id,file.id,expires);return json({url:`/api/commerce/orders/${row.id}/download?file_id=${encodeURIComponent(file.id)}&token=${token}`,filename:file.filename,expires_at:new Date(expires*1000).toISOString()});
  }
  if(['refund-request','withdrawal'].includes(action)){
   if(!['paid','refunded'].includes(row.status))throw new DomainError('ORDER_NOT_PAID','No completed payment is recorded for this order.',409);
   const kind=action==='withdrawal'?'withdrawal':'refund';
   await env.DB.prepare('INSERT OR IGNORE INTO pdf_refund_requests(id,order_id,kind,status,created_at) VALUES(?,?,?,\'received\',?)').bind(crypto.randomUUID(),row.id,kind,stamp()).run();
   const receipt=await env.DB.prepare('SELECT * FROM pdf_refund_requests WHERE order_id=? AND kind=?').bind(row.id,kind).first();return json({request:receipt,message:'Request recorded, not a completed refund. Save your reference; email hello@fitrooted.com if you need help. No confirmation email is sent by this form.'});
  }
  return json({code:'NOT_FOUND'},404);
 }catch(error){if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message},error.status);return json({code:'PDF_UNAVAILABLE',message:'The guide service could not complete this request. Please retry later.'},503);}
}
