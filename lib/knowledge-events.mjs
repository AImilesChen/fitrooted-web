import {authReady} from './google-auth.mjs';
import {loadKnowledgePolicies,knowledgeViewer} from './knowledge-access.mjs';
import {sessionFor} from './member-store.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from './request-guards.mjs';

const events=new Set(['paywall_view','login_click','pricing_click']);
const slugPattern=/^[a-z0-9-]{1,80}$/;
const json=(data,status)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});

export async function handleKnowledgeEvent(request,env){
 try{
  if(request.method!=='POST')return json({code:'METHOD_NOT_ALLOWED'},405);
  checkWriteOrigin(request);const data=await readBoundedJson(request,2048);
  if(Object.keys(data).sort().join(',')!=='article_slug,event_type'||!slugPattern.test(data.article_slug||'')||!events.has(data.event_type))return json({code:'INVALID_EVENT',message:'Choose a valid knowledge event.'},400);
  const policies=await loadKnowledgePolicies(env.DB),policy=policies.get(data.article_slug);
  if(!policy||policy.access_tier==='public')return json({code:'INVALID_EVENT',message:'That article has no membership boundary.'},400);
  const user=authReady(env)?await sessionFor(env.DB,request):null,viewer=await knowledgeViewer(env.DB,user);
  if(viewer.status==='member')return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  await env.DB.prepare('INSERT INTO knowledge_conversion_events(id,article_slug,event_type,viewer_status,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),data.article_slug,data.event_type,viewer.status,new Date().toISOString()).run();
  return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
 }catch(error){if(error instanceof RequestError)return json({code:error.code,message:error.message},error.status);throw error;}
}
