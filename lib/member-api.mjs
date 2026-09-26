import {listMealPlans,writeMealPlan} from './meal-store.mjs';
import {listCourses,writeCourse} from './course-store.mjs';
import {publicationIssues} from './content-gate.mjs';
import {wellnessActions as wellnessTemplates} from './wellness.mjs';
import {listWellness,writeWellness} from './wellness-store.mjs';
import {listRoutines,writeRoutine} from './routine-store.mjs';
import {listTermRecords,writeTermRecord} from './term-record-store.mjs';
import {selectWellnessHomeReturn} from './wellness-home-return.mjs';
import {recordArticleRead,selectHomeReturn} from './home-return.mjs';
import {loadEditorialContent,editorialRevision,isEditorialAdmin} from './editorial-store.mjs';
import {requestAccountDeletion,exportCommerce} from './account-deletion.mjs';
import {assertAccountActive} from './account-freeze.mjs';
import {suggestPreferences,confirmPreferences} from './member-preferences.mjs';
import {planningAi} from './member-planning-ai.mjs';
import {confirmReviewPlan,planningTemplates,confirmPlan,saveLog,parseActivityText,createReview,parseBackupPlan} from './member-planning.mjs';
import {paymentReady} from './payments.mjs';
import {saveAction,listActions,deleteAction,deleteConversation} from './saved-actions.mjs';
import {listKnowledgeSaves,writeKnowledgeSave,deleteKnowledgeSave} from './knowledge-saves.mjs';
import {buildMemberKnowledgeSystem,listKnowledgeProgress,writeKnowledgeProgress} from './member-knowledge.mjs';
import {listKnowledgePlanItems,writeKnowledgePlanItem} from './knowledge-plan-items.mjs';
import {DomainError,CONSENT_VERSION,templates,weeklySummary,exactKeys,localScope,scopeMessage} from './member-domain.mjs';
import {authReady,beginGoogle,finishGoogle} from './google-auth.mjs';
import {sessionFor,sha256,cookieValue,secureCookie,stamp,reserveTask,rateLimit,accountUsage} from './member-store.mjs';
import {answerQuestion} from './deepseek.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';
import {ownedKits,resolveKitAiContext} from './kit-membership.mjs';
import {listOwnProductFeedback,submitProductFeedback} from './product-feedback.mjs';
const json=(data,status=200)=>Response.json({request_id:crypto.randomUUID(),...data},{status,headers:{'Cache-Control':'no-store'}});
export async function handleMember(request,env){
 const path=new URL(request.url).pathname,method=request.method;
 try{
 const paths=new Set(['/api/meal-plans','/api/wellness','/api/routines','/api/term-records','/api/knowledge-saves','/api/knowledge-progress','/api/knowledge-plan-items','/api/product-feedback','/api/wellness-home','/api/home-return','/api/plans/from-review','/api/profile/suggest','/api/chat/cancel','/api/logs/ai-preview','/api/reviews/ai','/api/logs/preview','/api/reviews','/api/reviews/delete','/api/actions/save','/api/actions/delete','/api/conversations/delete','/api/capabilities','/api/auth/session','/api/auth/google','/api/auth/callback/google','/api/auth/logout','/api/member','/api/onboarding','/api/data/export','/api/data/delete','/api/profile/confirm','/api/plans/confirm','/api/plans/delete','/api/logs','/api/logs/delete','/api/consents/ai','/api/chat/messages']);
 paths.add('/api/courses');
 if(!paths.has(path))return json({code:'NOT_FOUND',message:'Endpoint not found.'},404);
 const dualMethod=path==='/api/home-return'||path==='/api/knowledge-saves'||path==='/api/knowledge-progress'||path==='/api/knowledge-plan-items'||path==='/api/product-feedback',getOnly=['/api/capabilities','/api/auth/session','/api/auth/callback/google','/api/member','/api/wellness-home'].includes(path);
 if(!(dualMethod?['GET','POST'].includes(method):method===(getOnly?'GET':'POST')))return new Response(null,{status:405,headers:{Allow:dualMethod?'GET, POST':getOnly?'GET':'POST','Cache-Control':'no-store'}});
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
 if(path==='/api/wellness-home'&&method==='GET'){
  if(!user.adult_confirmed_at||user.consent_version!==CONSENT_VERSION)return json({items:[]});
  const [courses,actions,editorial]=await Promise.all([listCourses(env.DB,user.id),listWellness(env.DB,user.id),loadEditorialContent(env.DB)]);
  return json({items:selectWellnessHomeReturn({progress:courses.progress,actions,knowledgeNodes:editorial.knowledgeNodes,sources:editorial.sources})});
 }
 if(path==='/api/home-return'){
  if(!user.adult_confirmed_at||user.consent_version!==CONSENT_VERSION)return method==='GET'?json({summary:null}):json({code:'ONBOARDING_REQUIRED',message:'Review the account terms and adult confirmation first.'},403);
  const editorial=await loadEditorialContent(env.DB);
  if(method==='POST'){
   await assertAccountActive(env.DB,user.id);const data=await readBoundedJson(request);exactKeys(data,['slug']);
   return json(await recordArticleRead(env.DB,user.id,data.slug,editorial.knowledgeNodes,editorial.sources));
  }
  const [reads,savedActions,conversations]=await Promise.all([
   env.DB.prepare('SELECT article_slug,updated_at FROM user_reading_history WHERE user_id=? ORDER BY updated_at DESC,article_slug LIMIT 50').bind(user.id).all(),
   listActions(env.DB,user.id),
   env.DB.prepare('SELECT id,question,created_at FROM conversations WHERE user_id=? AND created_at>=? ORDER BY created_at DESC,id DESC LIMIT 1').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all()
  ]);
  return json({summary:selectHomeReturn({reads:reads.results,savedActions,conversations:conversations.results,knowledgeNodes:editorial.knowledgeNodes,sources:editorial.sources})});
 }
 if(path==='/api/member'&&method==='GET'){
 const common={editorial_admin:isEditorialAdmin(env,user.email),email:user.email,csrf:user.csrf,onboarded:!!user.adult_confirmed_at,ai_consent:!!user.ai_consent_at,profile:JSON.parse(user.profile),version:user.version,payments:paymentReady(env),payment_test:true,ai_enabled:env.AI_ENABLED==='true'&&!!env.DEEPSEEK_API_KEY};
 if(new URL(request.url).searchParams.get('view')==='feedback')return json({...common,product_feedback:await listOwnProductFeedback(env.DB,user.id)});
 const preferenceHistory=async()=>(await env.DB.prepare('SELECT version,profile,source,source_conversation_id,confirmed_at FROM preference_versions WHERE user_id=? ORDER BY version DESC LIMIT 100').bind(user.id).all()).results.map(v=>({...v,profile:JSON.parse(v.profile)}));
 if(new URL(request.url).searchParams.get('view')==='account'){
  const [usage,purchasedProducts,history]=await Promise.all([accountUsage(env.DB,user.id),ownedKits(env.DB,user.id),preferenceHistory()]);
  return json({...common,...usage,purchased_products:purchasedProducts,preference_history:history});
 }
 const [plans,logs,chats,usage]=await Promise.all([
 env.DB.prepare('SELECT id,template_id,days,minutes,version,created_at,previous_id,snapshot,backup_plan FROM plans WHERE user_id=? ORDER BY version DESC,created_at DESC LIMIT 100').bind(user.id).all(),
 env.DB.prepare('SELECT id,date,activity,minutes,timezone,plan_version_id,revision,training_details FROM activity_logs WHERE user_id=? ORDER BY date DESC LIMIT 366').bind(user.id).all(),
 env.DB.prepare('SELECT id,question,answer,sources,created_at,profile_version,product_id,product_version,product_section_id FROM conversations WHERE user_id=? AND created_at>=? ORDER BY created_at DESC LIMIT 40').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all(),
 accountUsage(env.DB,user.id)
 ]);
 // Keep each wave within D1's per-invocation simultaneous-connection limit.
 const [editorial,history,reviews]=await Promise.all([
 loadEditorialContent(env.DB),preferenceHistory(),
 env.DB.prepare('SELECT id,result,stale FROM activity_reviews WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(user.id).all(),
 ]);
 // listTermRecords performs four reads concurrently, so give it a smaller wave.
 const [termRecords,wellnessActions,savedActions]=await Promise.all([
 listTermRecords(env.DB,user.id),listWellness(env.DB,user.id),listActions(env.DB,user.id)
 ]);
 const [dailyRoutines,readingHistory,purchasedProducts]=await Promise.all([
 listRoutines(env.DB,user.id),
 env.DB.prepare('SELECT article_slug,updated_at FROM user_reading_history WHERE user_id=? ORDER BY updated_at DESC,article_slug').bind(user.id).all(),
 ownedKits(env.DB,user.id)
 ]);
 const [savedKnowledge,knowledgePlanItems]=await Promise.all([listKnowledgeSaves(env.DB,user.id,editorial),listKnowledgePlanItems(env.DB,user.id,editorial)]);
 const knowledgeSystem=await buildMemberKnowledgeSystem(env.DB,user,editorial,savedKnowledge);
 return json({...common,purchased_products:purchasedProducts,preference_history:history,plans:plans.results.map(({backup_plan,...p})=>({...p,days:JSON.parse(p.days),backup:parseBackupPlan(backup_plan)})),logs:logs.results,chats:chats.results.map(c=>({...c,sources:JSON.parse(c.sources)})),review:weeklySummary(logs.results),templates,planning_templates:planningTemplates,plan_revision:user.plan_revision||0,knowledge_plan_revision:user.knowledge_plan_revision||0,reviews:reviews.results.map(r=>({...JSON.parse(r.result),id:r.id,stale:!!r.stale})),...usage,wellness_actions:wellnessActions,daily_routines:dailyRoutines,term_records:termRecords,saved_actions:savedActions,saved_knowledge:savedKnowledge,knowledge_system:knowledgeSystem,knowledge_plan_items:knowledgePlanItems,knowledge_reading_history:readingHistory.results});}
 // Data controls remain available even if onboarding was never completed.
 if(path==='/api/data/export'&&method==='POST'){
 const editorial=await loadEditorialContent(env.DB),planExport=(await env.DB.prepare('SELECT id,template_id,days,minutes,version,previous_id,snapshot,backup_plan,created_at FROM plans WHERE user_id=?').bind(user.id).all()).results.map(({backup_plan,...plan})=>({...plan,backup:parseBackupPlan(backup_plan)}));const result={meal_plans:await listMealPlans(env.DB,user.id),...await exportCommerce(env.DB,user.id),exported_at:stamp(),account:{email:user.email,created_at:user.created_at,preferences:JSON.parse(user.profile)},preference_versions:(await env.DB.prepare('SELECT version,profile,source,source_conversation_id,confirmed_at FROM preference_versions WHERE user_id=?').bind(user.id).all()).results,plans:planExport,activities:(await env.DB.prepare('SELECT date,activity,minutes,timezone,plan_version_id,revision,training_details FROM activity_logs WHERE user_id=?').bind(user.id).all()).results,reviews:(await env.DB.prepare('SELECT id,result,stale FROM activity_reviews WHERE user_id=?').bind(user.id).all()).results,product_feedback:await listOwnProductFeedback(env.DB,user.id),wellness_actions:await listWellness(env.DB,user.id),daily_routines:await listRoutines(env.DB,user.id),term_records:await listTermRecords(env.DB,user.id),reading_history:(await env.DB.prepare('SELECT article_slug,updated_at FROM user_reading_history WHERE user_id=? ORDER BY updated_at DESC,article_slug').bind(user.id).all()).results,knowledge_progress:await listKnowledgeProgress(env.DB,user.id),knowledge_plan_items:await listKnowledgePlanItems(env.DB,user.id,editorial),saved_actions:await listActions(env.DB,user.id),saved_knowledge:await listKnowledgeSaves(env.DB,user.id,editorial),conversations:(await env.DB.prepare('SELECT question,answer,sources,created_at,product_id,product_version,product_section_id FROM conversations WHERE user_id=? AND created_at>=?').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all()).results};
 result.movement_learning=await listCourses(env.DB,user.id);
 return new Response(JSON.stringify(result,null,2),{headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="fitrooted-export.json"','Cache-Control':'no-store'}});}
 if(path==='/api/data/delete'&&method==='POST'){
 const data=await readBoundedJson(request);if(data.confirm!=='DELETE')throw new DomainError('CONFIRM_REQUIRED','Type DELETE to remove your account and saved data.');
 const outcome=await requestAccountDeletion(env,user.id);
 return new Response(JSON.stringify(outcome),{headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(outcome.deleted?{'Set-Cookie':secureCookie('__Host-fitrooted','',0)}:{})}});}
 if(!user.adult_confirmed_at||user.consent_version!==CONSENT_VERSION)throw new DomainError('ONBOARDING_REQUIRED','Review the account terms and adult confirmation first.',403);
 if(path==='/api/product-feedback'){
  if(method==='GET')return json({items:await listOwnProductFeedback(env.DB,user.id)});
  await rateLimit(env.DB,'product-feedback:'+user.id,5);
  return json(await submitProductFeedback(env.DB,user.id,await readBoundedJson(request,4096)),201);
 }
 if(path==='/api/courses'){await assertAccountActive(env.DB,user.id);return json(await writeCourse(env.DB,user.id,await readBoundedJson(request)));}
 if(path==='/api/meal-plans'){await assertAccountActive(env.DB,user.id);const d=await readBoundedJson(request);if(d.op==='save'){const e=await loadEditorialContent(env.DB);const a=e.knowledgeNodes.find(n=>n.slug==='wellness-meal-prep');if(!a||publicationIssues(a,e.sources).length)throw new DomainError('MEALS_UNAVAILABLE','The supporting content is being reviewed.',409);}return json(await writeMealPlan(env.DB,user.id,d));}
 if(path==='/api/wellness'){await assertAccountActive(env.DB,user.id);const d=await readBoundedJson(request);if(d.op==='save'){const e=await loadEditorialContent(env.DB);const template=wellnessTemplates.find(a=>a.id===d.action_id);const article=e.knowledgeNodes.find(n=>n.slug===template?.slug);if(!article||publicationIssues(article,e.sources).length)throw new DomainError('ACTION_UNAVAILABLE','This action is not currently published. Choose another starting point.',409);}return json(await writeWellness(env.DB,user.id,d));}
 if(path==='/api/routines'){
  await assertAccountActive(env.DB,user.id);const d=await readBoundedJson(request),editorial=await loadEditorialContent(env.DB);
  const available=wellnessTemplates.filter(template=>template.goal==='routine'&&editorial.knowledgeNodes.some(article=>article.slug===template.slug&&!publicationIssues(article,editorial.sources).length)).map(template=>template.id);
  let actionId=d.action_id;
  if(d.routine_id||d.op==='update'){const row=await env.DB.prepare('SELECT action_id FROM wellness_routines WHERE id=? AND user_id=?').bind(d.routine_id||d.id,user.id).first();actionId=row?.action_id||actionId;}
  if((d.op==='save'||d.op==='start_run'||(d.op==='update'&&d.status==='active'))&&!available.includes(actionId))throw new DomainError('ROUTINE_UNAVAILABLE','This routine is not currently published. You can keep its history or remove the saved plan.',409);
  return json({...await writeRoutine(env.DB,user.id,d),available_action_ids:available});
 }
 if(path==='/api/term-records'){await assertAccountActive(env.DB,user.id);return json(await writeTermRecord(env.DB,user.id,await readBoundedJson(request)));}
 if(path==='/api/knowledge-saves'){
  const editorial=await loadEditorialContent(env.DB);if(method==='GET')return json({items:await listKnowledgeSaves(env.DB,user.id,editorial)});
  await assertAccountActive(env.DB,user.id);const data=await readBoundedJson(request);
  if(data.op==='save'){exactKeys(data,['op','item_type','item_id','collection','note','status','expected_version'],['expected_version']);return json(await writeKnowledgeSave(env.DB,user.id,data,editorial));}
  if(data.op==='delete'){exactKeys(data,['op','id','expected_version']);return json(await deleteKnowledgeSave(env.DB,user.id,data));}
  throw new DomainError('INVALID_KNOWLEDGE_SAVE','Choose save or delete.');
 }
 if(path==='/api/knowledge-progress'){
  const editorial=await loadEditorialContent(env.DB);if(method==='GET')return json({items:await listKnowledgeProgress(env.DB,user.id)});
  await assertAccountActive(env.DB,user.id);return json(await writeKnowledgeProgress(env.DB,user.id,await readBoundedJson(request),editorial));
 }
 if(path==='/api/knowledge-plan-items'){
  const editorial=await loadEditorialContent(env.DB);if(method==='GET')return json({items:await listKnowledgePlanItems(env.DB,user.id,editorial)});
  await assertAccountActive(env.DB,user.id);return json(await writeKnowledgePlanItem(env.DB,user.id,await readBoundedJson(request),editorial));
 }
 if(path==='/api/actions/save'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['conversation_id']);return json(await saveAction(env.DB,user.id,d.conversation_id));}
 if(path==='/api/actions/delete'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['id']);return json(await deleteAction(env.DB,user.id,d.id));}
 if(path==='/api/conversations/delete'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['id']);return json(await deleteConversation(env.DB,user.id,d.id));}
 if(path==='/api/profile/suggest'&&method==='POST')return json(await suggestPreferences(env.DB,user,await readBoundedJson(request)));
 if(path==='/api/profile/confirm'&&method==='POST')return json(await confirmPreferences(env.DB,user,await readBoundedJson(request)));
 if(path==='/api/plans/from-review'&&method==='POST')return json(await confirmReviewPlan(env.DB,user.id,await readBoundedJson(request)),201);
 if(path==='/api/plans/confirm'&&method==='POST')return json(await confirmPlan(env.DB,user.id,await readBoundedJson(request)),201);
 if(path==='/api/plans/delete'&&method==='POST'){
 const d=await readBoundedJson(request);exactKeys(d,['id']);const linked=await env.DB.prepare('SELECT id FROM activity_logs WHERE user_id=? AND plan_version_id=? LIMIT 1').bind(user.id,String(d.id)).first();if(linked)throw new DomainError('PLAN_IN_USE','This version is linked to historical activity. Remove or reassign those entries before removing the version.',409);await env.DB.batch([env.DB.prepare('UPDATE users SET plan_revision=plan_revision+1 WHERE id=? AND EXISTS(SELECT 1 FROM plans WHERE id=? AND user_id=?)').bind(user.id,String(d.id),user.id),env.DB.prepare('DELETE FROM plans WHERE id=? AND user_id=?').bind(String(d.id),user.id)]);return json({ok:true});}
 if(path==='/api/logs'&&method==='POST')return json(await saveLog(env.DB,user.id,await readBoundedJson(request)));
 if(path==='/api/logs/ai-preview'&&method==='POST')return json(await planningAi(request,env,user,'parse',await readBoundedJson(request)));
 if(path==='/api/reviews/ai'&&method==='POST')return json(await planningAi(request,env,user,'review',await readBoundedJson(request)));
 if(path==='/api/logs/preview'&&method==='POST')return json(parseActivityText(await readBoundedJson(request)));
 if(path==='/api/logs/delete'&&method==='POST'){
 const d=await readBoundedJson(request);exactKeys(d,['id']);await env.DB.prepare('DELETE FROM activity_logs WHERE id=? AND user_id=?').bind(String(d.id),user.id).run();return json({ok:true});}
 if(path==='/api/reviews'&&method==='POST')return json(await createReview(env.DB,user.id,await readBoundedJson(request)),201);
 if(path==='/api/reviews/delete'&&method==='POST'){const d=await readBoundedJson(request);exactKeys(d,['id']);await env.DB.prepare('DELETE FROM activity_reviews WHERE id=? AND user_id=?').bind(String(d.id),user.id).run();return json({ok:true});}
 if(path==='/api/consents/ai'&&method==='POST'){
 const data=await readBoundedJson(request);if(typeof data.allowed!=='boolean')throw new DomainError('INVALID_CONSENT','Choose whether to allow AI processing.');
 await env.DB.prepare('UPDATE users SET ai_consent_at=? WHERE id=?').bind(data.allowed?stamp():null,user.id).run();return json({allowed:data.allowed});}
 if(path==='/api/chat/cancel'&&method==='POST'){
 const data=await readBoundedJson(request);exactKeys(data,['request_id']);
 await env.DB.prepare("UPDATE ai_requests SET status='failed',code='STOPPED' WHERE id=? AND user_id=? AND status='pending'").bind(String(data.request_id),user.id).run();
 const row=await env.DB.prepare('SELECT status FROM ai_requests WHERE id=? AND user_id=?').bind(String(data.request_id),user.id).first();
 return json({status:row?.status||'not_found',message:row?.status==='complete'?'The checked answer already completed. Retry the same request to retrieve it.':'Stopped. An unfinished answer does not use a task.'});}
 if(path==='/api/chat/messages'&&method==='POST'){
 await assertAccountActive(env.DB,user.id);
 const contentRevision=await editorialRevision(env.DB);
 const editorial=await loadEditorialContent(env.DB);
 if(env.AI_ENABLED!=='true'||!env.DEEPSEEK_API_KEY)throw new DomainError('AI_UNAVAILABLE','AI access is not open yet. Manual planning and records are available.',503);
 if(!user.ai_consent_at)throw new DomainError('AI_CONSENT_REQUIRED','Review and allow DeepSeek processing before asking a question.',403);
 const data=await readBoundedJson(request);exactKeys(data,['question','request_id','context_slug','kit_id','kit_section_id','use_profile_context']);
 if(data.use_profile_context!==undefined&&typeof data.use_profile_context!=='boolean')throw new DomainError('INVALID_CONTEXT','Choose whether confirmed general preferences may be used.');
 const hasKitContext=data.kit_id!==undefined||data.kit_section_id!==undefined;
 if(hasKitContext&&data.context_slug)throw new DomainError('INVALID_CONTEXT','Use either an article or a purchased Kit section, not both.');
 const kitContext=hasKitContext?await resolveKitAiContext(env.DB,user.id,data):null;
 const contextSlug=kitContext?kitContext.allowed_slugs.find(slug=>editorial.knowledgeNodes.some(n=>n.slug===slug&&n.status==='published'&&n.ai_retrieval_allowed===true&&!publicationIssues(n,editorial.sources).length)):data.context_slug;
 if(kitContext&&!contextSlug)throw new DomainError('SOURCE_UNAVAILABLE','The checked knowledge for this Kit section is temporarily unavailable.',422);
 if(contextSlug!==undefined&&contextSlug!==''&&(typeof contextSlug!=='string'||!editorial.knowledgeNodes.some(n=>n.slug===contextSlug&&n.status==='published'&&n.ai_retrieval_allowed===true)))throw new DomainError('INVALID_CONTEXT','Choose a published article or clear the article context.');
 const code=localScope(data.question);if(code)throw new DomainError(code,scopeMessage(code));
 if(typeof data.request_id!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(data.request_id))throw new DomainError('INVALID_REQUEST','Use a valid request identifier.');
 await rateLimit(env.DB,'ai:'+user.id,5);
 const inputHash=await sha256(JSON.stringify({kind:'chat',question:data.question,context_slug:contextSlug||'',kit_id:kitContext?.product_id||'',kit_section_id:kitContext?.section_id||'',use_profile_context:data.use_profile_context!==false}));
 const reserved=await reserveTask(env.DB,user.id,data.request_id,'chat');
 if(reserved.existing){const old=reserved.existing;if(old.kind==='chat'&&old.status==='pending'&&old.input_hash===null)return json({code:'GENERATION_IN_PROGRESS',message:'This request is still in progress.'},409);if(old.kind!=='chat'||old.input_hash!==inputHash)throw new DomainError('INVALID_REQUEST','Use a new request identifier when changing the question or context.',409);if(old.status==='complete'){if(!old.response)throw new DomainError('ANSWER_REMOVED','This answer was deleted or expired. It cannot be replayed.',410);return json(JSON.parse(old.response));}if(old.status==='pending')return json({code:'GENERATION_IN_PROGRESS',message:'This request is still in progress.'},409);throw new DomainError(old.code||'GENERATION_FAILED','This request did not complete. Submit a new request to try again.',422);}
 await env.DB.prepare('UPDATE ai_requests SET input_hash=? WHERE id=? AND user_id=?').bind(inputHash,data.request_id,user.id).run();
 try{
 const history=(await env.DB.prepare('SELECT id,question,answer FROM conversations WHERE user_id=? AND created_at>=? ORDER BY created_at DESC LIMIT 3').bind(user.id,new Date(Date.now()-90*86400000).toISOString()).all()).results.reverse();
 const confirmedProfile=data.use_profile_context===false?{}:JSON.parse(user.profile),contextFacts=[];
 if(Number.isInteger(confirmedProfile.minutes)&&confirmedProfile.minutes>0)contextFacts.push(`${confirmedProfile.minutes} minutes available`);
 if(typeof confirmedProfile.equipment==='string'&&confirmedProfile.equipment)contextFacts.push(`Equipment: ${confirmedProfile.equipment.replaceAll('-',' ')}`);
 if(typeof confirmedProfile.experience==='string'&&confirmedProfile.experience)contextFacts.push(`Experience: ${confirmedProfile.experience.replaceAll('-',' ')}`);
 const answer=await answerQuestion(env,data.question,history,confirmedProfile,{contextSlug:contextSlug||undefined,allowedSlugs:kitContext?.allowed_slugs,kitContext:kitContext?{product_id:kitContext.product_id,product_title:kitContext.product_title,product_version:kitContext.product_version,section_id:kitContext.section_id,section_title:kitContext.section_title,section_purpose:kitContext.section_purpose}:null,nodes:editorial.knowledgeNodes,sources:editorial.sources});
 answer.context_facts=contextFacts;
 answer.next_step=editorial.knowledgeNodes.find(node=>answer.source_ids.includes(node.id))?.next||'';
 // Recheck consent and session after generation, before storing or returning any answer.
 const current=await sessionFor(env.DB,request);if(!current?.ai_consent_at)throw new DomainError('AI_CONSENT_REQUIRED','AI access was withdrawn. The answer was not saved.',403);
 if(kitContext)await resolveKitAiContext(env.DB,user.id,data);
 for(const old of history){if(!await env.DB.prepare('SELECT id FROM conversations WHERE id=? AND user_id=?').bind(old.id,user.id).first())throw new DomainError('CONTEXT_CHANGED','A previous conversation was deleted. Please start a new request.',409);}
 const latest=await loadEditorialContent(env.DB);if(answer.source_ids.some(id=>!latest.knowledgeNodes.some(n=>n.id===id&&!publicationIssues(n,latest.sources).length)))throw new DomainError('SOURCE_UNAVAILABLE','A cited source changed during generation. No task was charged.',422);
 answer.conversation_id=crypto.randomUUID();answer.profile_version=user.version;if(kitContext)answer.kit_context={product_id:kitContext.product_id,product_title:kitContext.product_title,product_version:kitContext.product_version,section_id:kitContext.section_id,section_title:kitContext.section_title};
 const committed=await env.DB.batch([
 env.DB.prepare("UPDATE ai_requests SET status='complete',response=? WHERE id=? AND user_id=? AND status='pending' AND expires_at>? AND EXISTS(SELECT 1 FROM users u JOIN sessions s ON u.id=s.user_id WHERE u.id=? AND u.ai_consent_at=? AND s.token_hash=? AND s.expires_at>?) AND EXISTS(SELECT 1 FROM editorial_meta WHERE singleton=1 AND revision=?)").bind(JSON.stringify(answer),data.request_id,user.id,stamp(),user.id,user.ai_consent_at,await sha256(cookieValue(request,'__Host-fitrooted')),stamp(),contentRevision),
 env.DB.prepare("INSERT INTO conversations(id,user_id,request_id,question,answer,sources,created_at,profile_version,product_id,product_version,product_section_id) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM ai_requests WHERE id=? AND status='complete')").bind(answer.conversation_id,user.id,data.request_id,data.question,answer.answer,JSON.stringify([...answer.sources,...answer.evidence_sources]),stamp(),user.version,kitContext?.product_id||null,kitContext?.product_version||null,kitContext?.section_id||null,data.request_id)]);
 if(!committed[0].meta.changes)throw new DomainError('GENERATION_FAILED','The request expired before it could be saved.',409);
 return json(answer);
 }catch(error){await env.DB.prepare("UPDATE ai_requests SET status='failed',code=? WHERE id=? AND status='pending'").bind(error instanceof DomainError?error.code:'GENERATION_FAILED',data.request_id).run();throw error;}}
 if(/^\/api\/(checkout|payments|subscription|downloads|orders)/.test(path))throw new DomainError('PAYMENTS_CLOSED','Purchases are not open. No payment has been taken.',503);
 return json({code:'NOT_FOUND',message:'Endpoint not found.'},404);
 }catch(error){if(error instanceof DomainError||error instanceof RequestError)return json({code:error.code,message:error.message,retryable:![400,401,403,422].includes(error.status)},error.status);return json({code:'SERVICE_UNAVAILABLE',message:'The service could not complete this request. Please try again.',retryable:true},503);}
}
