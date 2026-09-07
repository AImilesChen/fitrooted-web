import {paymentReady} from './payments.mjs';
import {saveAction,listActions,deleteAction,deleteConversation} from './saved-actions.mjs';
import {knowledgeNodes} from './editorial-content.mjs';
import {DomainError,CONSENT_VERSION,templates,validateProfile,validatePlan,validateLog,weeklySummary,exactKeys,localScope,scopeMessage} from './member-domain.mjs';
import {authReady,beginGoogle,finishGoogle} from './google-auth.mjs';
import {sessionFor,sha256,cookieValue,secureCookie,stamp,reserveTask,rateLimit,accountUsage} from './member-store.mjs';
import {answerQuestion} from './deepseek.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
const json=(data,status=200)=>Response.json({request_id:crypto.randomUUID(),...data},{status,headers:{'Cache-Control':'no-store'}});
export async function handleMember(request,env){
 const path=new URL(request.url).pathname,method=request.method;
 try{
 const paths=new Set(['/api/actions/save','/api/actions/delete','/api/conversations/delete','/api/capabilities','/api/auth/session','/api/auth/google','/api/auth/callback/google','/api/auth/logout','/api/member','/api/onboarding','/api/data/export','/api/data/delete','/api/profile/confirm','/api/plans/confirm','/api/plans/delete','/api/logs','/api/logs/delete','/api/consents/ai','/api/chat/messages']);
 if(!paths.has(path))return json({code:'NOT_FOUND',message:'Endpoint not found.'},404);
 const getOnly=['/api/capabilities','/api/auth/session','/api/auth/callback/google','/api/member'].includes(path);
 if(method!==(getOnly?'GET':'POST'))return new Response(null,{status:405,headers:{Allow:getOnly?'GET':'POST','Cache-Control':'no-store'}});
 if(path==='/api/capabilities'&&method==='GET')return json({google:authReady(env),ai:authReady(env)&&env.AI_ENABLED==='true'&&!!env.DEEPSEEK_API_KEY,payments:paymentReady(env),payment_test:true});
 if(path==='/api/auth/session'&&method==='GET'){
 const user=authReady(env)?await sessionFor(env.DB,request):null;
 return json(user?{authenticated:true,user:{email:user.email},csrf:user.csrf,onboarded:!!user.adult_confirmed_at}:{authenticated:false,user:null});}
 if(path==='/api/auth/callback/google'&&method==='GET'){
 if(!authReady(env))return Response.redirect('https://fitrooted.com/login?error=unavailable',303);
 try{const cookie=await finishGoogle(env,request);const headers=new Headers({Location:env.SITE_URL+'/app','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});headers.append('Set-Cookie',cookie);headers.append('Set-Cookie',secureCookie('__Host-fitrooted-oauth','',0));return new Response(null,{status:303,headers});}
 catch{return new Response(null,{status:303,headers:{Location:env.SITE_URL+'/login?error=login_failed','Set-Cookie':secureCookie('__Host-fitrooted-oauth','',0),'Cache-Control':'no-store'}});}}
 if(method!=='GET'){checkWriteOrigin(request);}
 if(!authReady(env))throw new DomainError('SERVICE_UNAVAILABLE','Accounts are not open yet. You can still explore the reading collection.',503);
 if(path==='/api/auth/google'&&method==='POST'){
 await readBoundedJson(request);await rateLimit(env.DB,'login:'+await sha256(request.headers.get('cf-connecting-ip')||'unknown'),6);
 const result=await beginGoogle(env);return new Response(JSON.stringify({url:result.url}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':result.cookie}});}
 const user=await sessionFor(env.DB,request);if(!user)throw new DomainError('AUTH_REQUIRED','Sign in to continue.',401);
 if(method!=='GET'&&request.headers.get('x-csrf-token')!==user.csrf)throw new DomainError('CSRF_REJECTED','Reload this page before trying again.',403);
 if(method!=='GET')await rateLimit(env.DB,'write:'+user.id,20);
 if(path==='/api/auth/logout'&&method==='POST'){
 await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(cookieValue(request,'__Host-fitrooted'))).run();
 return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':secureCookie('__Host-fitrooted','',0)}});}
 if(path==='/api/onboarding'&&method==='POST'){
 const data=await readBoundedJson(request);exactKeys(data,['adult','terms','version']);if(data.adult!==true||data.terms!==true||data.version!==CONSENT_VERSION)throw new DomainError('CONSENT_REQUIRED','Confirm you are 18 or older and review the current terms.');
 await env.DB.prepare('UPDATE users SET adult_confirmed_at=?,consent_version=? WHERE id=?').bind(stamp(),CONSENT_VERSION,user.id).run();return json({ok:true});}
 if(path==='/api/member'&&method==='GET'){
 const [plans,logs,chats,usage]=await Promise.all([
 env.DB.prepare('SELECT id,template_id,days,minutes,version,created_at FROM plans WHERE user_id=? ORDER BY created_at DESC LIMIT 20').bind(user.id).all(),
 env.DB.prepare('SELECT id,date,activity,minutes FROM activity_logs WHERE user_id=? ORDER BY date DESC LIMIT 366').bind(user.id).all(),
 env.DB.prepare('SELECT id,question,answer,sources,created_at FROM conversations WHERE user_id=? AND created_at>=? ORDER BY created_at DESC LIMIT 40').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all(),
 accountUsage(env.DB,user.id)]);
 return json({email:user.email,csrf:user.csrf,onboarded:!!user.adult_confirmed_at,ai_consent:!!user.ai_consent_at,profile:JSON.parse(user.profile),version:user.version,plans:plans.results.map(p=>({...p,days:JSON.parse(p.days)})),logs:logs.results,chats:chats.results.map(c=>({...c,sources:JSON.parse(c.sources)})),review:weeklySummary(logs.results),templates,...usage,saved_actions:await listActions(env.DB,user.id),payments:paymentReady(env),payment_test:true,ai_enabled:env.AI_ENABLED==='true'&&!!env.DEEPSEEK_API_KEY});}
 // Data controls remain available even if onboarding was never completed.
 if(path==='/api/data/export'&&method==='POST'){
 const result={exported_at:stamp(),account:{email:user.email,created_at:user.created_at,preferences:JSON.parse(user.profile)},plans:(await env.DB.prepare('SELECT template_id,days,minutes,created_at FROM plans WHERE user_id=?').bind(user.id).all()).results,activities:(await env.DB.prepare('SELECT date,activity,minutes FROM activity_logs WHERE user_id=?').bind(user.id).all()).results,saved_actions:await listActions(env.DB,user.id),conversations:(await env.DB.prepare('SELECT question,answer,sources,created_at FROM conversations WHERE user_id=? AND created_at>=?').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all()).results};
 return new Response(JSON.stringify(result,null,2),{headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="fitrooted-export.json"','Cache-Control':'no-store'}});}
 if(path==='/api/data/delete'&&method==='POST'){
 const data=await readBoundedJson(request);if(data.confirm!=='DELETE')throw new DomainError('CONFIRM_REQUIRED','Type DELETE to remove your account and saved data.');
 const ongoing=await env.DB.prepare("SELECT id FROM subscriptions WHERE user_id=? AND status NOT IN ('canceled','incomplete_expired') LIMIT 1").bind(user.id).first();const checkout=await env.DB.prepare('SELECT user_id FROM payment_checkouts WHERE user_id=? AND expires_at>?').bind(user.id,Math.floor(Date.now()/1000)).first();if(checkout)throw new DomainError('CHECKOUT_PENDING','A test checkout is still open. Let it expire before deleting this account, or contact support.',409);if(ongoing)throw new DomainError('SUBSCRIPTION_ACTIVE','Cancel the subscription before deleting this account. Contact support if you need immediate cancellation.',409);
 await env.DB.prepare('DELETE FROM users WHERE id=?').bind(user.id).run();return new Response(JSON.stringify({deleted:true}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':secureCookie('__Host-fitrooted','',0)}});}
 if(!user.adult_confirmed_at||user.consent_version!==CONSENT_VERSION)throw new DomainError('ONBOARDING_REQUIRED','Review the account terms and adult confirmation first.',403);
 if(path==='/api/actions/save'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['conversation_id']);return json(await saveAction(env.DB,user.id,d.conversation_id));}
 if(path==='/api/actions/delete'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['id']);return json(await deleteAction(env.DB,user.id,d.id));}
 if(path==='/api/conversations/delete'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['id']);return json(await deleteConversation(env.DB,user.id,d.id));}
 if(path==='/api/profile/confirm'&&method==='POST'){
 const data=await readBoundedJson(request),profile=validateProfile(data);
 const result=await env.DB.prepare('UPDATE users SET profile=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(profile),user.id,data.version).run();
 if(!result.meta.changes)throw new DomainError('VERSION_CONFLICT','Preferences changed in another window. Reload and review before saving.',409);
 return json({profile,version:data.version+1});}
 if(path==='/api/plans/confirm'&&method==='POST'){
 const data=validatePlan(await readBoundedJson(request));const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM plans WHERE user_id=?').bind(user.id).first();if(count.n>=20)throw new DomainError('CAPACITY_REACHED','Delete an old plan before saving another.',409);
 const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO plans(id,user_id,template_id,days,minutes,created_at) VALUES(?,?,?,?,?,?)').bind(id,user.id,data.template_id,JSON.stringify(data.days),data.minutes,stamp()).run();return json({id,saved:true},201);}
 if(path==='/api/plans/delete'&&method==='POST'){
 const data=await readBoundedJson(request);await env.DB.prepare('DELETE FROM plans WHERE id=? AND user_id=?').bind(String(data.id),user.id).run();return json({ok:true});}
 if(path==='/api/logs'&&method==='POST'){
 const data=validateLog(await readBoundedJson(request));await env.DB.prepare('INSERT INTO activity_logs(id,user_id,date,activity,minutes,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,date,activity) DO UPDATE SET minutes=excluded.minutes').bind(crypto.randomUUID(),user.id,data.date,data.activity,data.minutes,stamp()).run();return json({saved:true});}
 if(path==='/api/logs/delete'&&method==='POST'){
 const data=await readBoundedJson(request);await env.DB.prepare('DELETE FROM activity_logs WHERE id=? AND user_id=?').bind(String(data.id),user.id).run();return json({ok:true});}
 if(path==='/api/consents/ai'&&method==='POST'){
 const data=await readBoundedJson(request);if(typeof data.allowed!=='boolean')throw new DomainError('INVALID_CONSENT','Choose whether to allow AI processing.');
 await env.DB.prepare('UPDATE users SET ai_consent_at=? WHERE id=?').bind(data.allowed?stamp():null,user.id).run();return json({allowed:data.allowed});}
 if(path==='/api/chat/messages'&&method==='POST'){
 if(env.AI_ENABLED!=='true'||!env.DEEPSEEK_API_KEY)throw new DomainError('AI_UNAVAILABLE','AI access is not open yet. Manual planning and records are available.',503);
 if(!user.ai_consent_at)throw new DomainError('AI_CONSENT_REQUIRED','Review and allow DeepSeek processing before asking a question.',403);
 const data=await readBoundedJson(request);exactKeys(data,['question','request_id','context_slug']);
 if(data.context_slug!==undefined&&data.context_slug!==''&&(typeof data.context_slug!=='string'||!knowledgeNodes.some(n=>n.slug===data.context_slug&&n.status==='published'&&n.ai_retrieval_allowed===true)))throw new DomainError('INVALID_CONTEXT','Choose a published article or clear the article context.');
 const code=localScope(data.question);if(code)throw new DomainError(code,scopeMessage(code));
 if(typeof data.request_id!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(data.request_id))throw new DomainError('INVALID_REQUEST','Use a valid request identifier.');
 await rateLimit(env.DB,'ai:'+user.id,5);
 const reserved=await reserveTask(env.DB,user.id,data.request_id,'chat');
 if(reserved.existing){const old=reserved.existing;if(old.status==='complete'){if(!old.response)throw new DomainError('ANSWER_REMOVED','This answer was deleted or expired. It cannot be replayed.',410);return json(JSON.parse(old.response));}if(old.status==='pending')return json({code:'GENERATION_IN_PROGRESS',message:'This request is still in progress.'},409);throw new DomainError(old.code||'GENERATION_FAILED','This request did not complete. Submit a new request to try again.',422);}
 try{
 const history=(await env.DB.prepare('SELECT question,answer FROM conversations WHERE user_id=? AND created_at>=? ORDER BY created_at DESC LIMIT 3').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all()).results.reverse();
 const answer=await answerQuestion(env,data.question,history,JSON.parse(user.profile),{contextSlug:data.context_slug||undefined});
 // Recheck consent and session after generation, before storing or returning any answer.
 const current=await sessionFor(env.DB,request);if(!current?.ai_consent_at)throw new DomainError('AI_CONSENT_REQUIRED','AI access was withdrawn. The answer was not saved.',403);
 answer.conversation_id=crypto.randomUUID();
 const committed=await env.DB.batch([
 env.DB.prepare("UPDATE ai_requests SET status='complete',response=? WHERE id=? AND user_id=? AND status='pending' AND expires_at>?").bind(JSON.stringify(answer),data.request_id,user.id,stamp()),
 env.DB.prepare("INSERT INTO conversations(id,user_id,request_id,question,answer,sources,created_at) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM ai_requests WHERE id=? AND status='complete')").bind(answer.conversation_id,user.id,data.request_id,data.question,answer.answer,JSON.stringify(answer.sources),stamp(),data.request_id)]);
 if(!committed[0].meta.changes)throw new DomainError('GENERATION_FAILED','The request expired before it could be saved.',409);
 return json(answer);
 }catch(error){await env.DB.prepare("UPDATE ai_requests SET status='failed',code=? WHERE id=? AND status='pending'").bind(error instanceof DomainError?error.code:'GENERATION_FAILED',data.request_id).run();throw error;}}
 if(/^\/api\/(checkout|payments|subscription|downloads|orders)/.test(path))throw new DomainError('PAYMENTS_CLOSED','Purchases are not open. No payment has been taken.',503);
 return json({code:'NOT_FOUND',message:'Endpoint not found.'},404);
 }catch(error){if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message,retryable:![400,401,403,422].includes(error.status)},error.status);return json({code:'SERVICE_UNAVAILABLE',message:'The service could not complete this request. Please try again.',retryable:true},503);}
}
