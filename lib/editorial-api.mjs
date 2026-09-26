import {authReady} from './google-auth.mjs';
import {sessionFor,rateLimit,sha256} from './member-store.mjs';
import {DomainError,exactKeys} from './member-domain.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
import {isEditorialAdmin,editorialDashboard,saveEditorialDraft,reviewEditorialDraft,publishEditorialDraft,setArticleWithdrawal,setSourceWithdrawal,submitEditorialFeedback,resolveEditorialFeedback} from './editorial-store.mjs';
import {saveSourceDraft,reviewSourceDraft,publishSourceDraft} from './editorial-sources.mjs';
import {listProductFeedbackForAdmin,updateProductFeedback} from './product-feedback.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const mutations={
 '/api/editorial/source-draft':[saveSourceDraft,['source_id','base_revision','source']],
 '/api/editorial/source-review':[reviewSourceDraft,['id','confirm','review_note']],
 '/api/editorial/source-publish':[publishSourceDraft,['id','confirm']],
 '/api/editorial/draft':[saveEditorialDraft,['slug','base_revision','article']],
 '/api/editorial/review':[reviewEditorialDraft,['id','confirm','review_note']],
 '/api/editorial/publish':[publishEditorialDraft,['id','confirm','access_tier','trial_available']],
 '/api/editorial/article-state':[setArticleWithdrawal,['slug','withdrawn','reason']],
 '/api/editorial/source-state':[setSourceWithdrawal,['source_id','withdrawn','reason']],
 '/api/editorial/resolve-feedback':[resolveEditorialFeedback,['id','status','resolution']],
 '/api/editorial/resolve-product-feedback':[updateProductFeedback,['id','status','resolution']],
 '/api/feedback':[submitEditorialFeedback,['article_slug','category']],
};
export async function handleEditorial(request,env){
 try{
  const path=new URL(request.url).pathname;
  if(path!=='/api/editorial'&&!mutations[path])return json({code:'NOT_FOUND',message:'Endpoint not found.'},404);
  const get=path==='/api/editorial';if(request.method!==(get?'GET':'POST'))return new Response(null,{status:405,headers:{Allow:get?'GET':'POST','Cache-Control':'no-store'}});
  if(!get)checkWriteOrigin(request);
  if(path==='/api/feedback'){
   if(!env.DB)throw new DomainError('SERVICE_UNAVAILABLE','Feedback is temporarily unavailable.',503);
   await rateLimit(env.DB,'feedback:'+await sha256(request.headers.get('cf-connecting-ip')||'unknown'),5);
   const data=await readBoundedJson(request,2048);exactKeys(data,['article_slug','category']);
   const user=await sessionFor(env.DB,request);
   return json(await submitEditorialFeedback(env.DB,user?.id||null,data));
  }
  if(!authReady(env))throw new DomainError('SERVICE_UNAVAILABLE','Sign-in is not available yet.',503);
  const user=await sessionFor(env.DB,request);if(!user)throw new DomainError('AUTH_REQUIRED','Sign in to continue.',401);
  if(!isEditorialAdmin(env,user.email))throw new DomainError('FORBIDDEN','This account does not have editorial access.',403);
  if(get)return json({csrf:user.csrf,...await editorialDashboard(env.DB),product_feedback:await listProductFeedbackForAdmin(env.DB)});
  if(request.headers.get('x-csrf-token')!==user.csrf)throw new DomainError('CSRF_REJECTED','Reload before trying again.',403);
  await rateLimit(env.DB,'editorial:'+user.id,path==='/api/feedback'?5:20);
  const data=await readBoundedJson(request,path==='/api/editorial/draft'?65536:4096),[handler,keys]=mutations[path];exactKeys(data,keys);
  return json(await handler(env.DB,user.id,data));
 }catch(error){
  if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message},error.status||400);
  return json({code:'EDITORIAL_UNAVAILABLE',message:'The editorial service is temporarily unavailable. Please retry.'},503);
 }
}
