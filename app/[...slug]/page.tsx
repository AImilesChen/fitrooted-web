import {OrderAdmin} from '../../components/order-admin';
import {notFound,redirect} from 'next/navigation';
import Site from '../../components/site';
import MemberApp from '../../components/member-app';
import EditorialAdmin from '../../components/editorial-admin';
import {headers} from 'next/headers';
import {runtimeEnv} from '../../lib/runtime-env.mjs';
import {sessionFor} from '../../lib/member-store.mjs';
import {authReady} from '../../lib/google-auth.mjs';
import {routeMap,isPrivate} from '../../lib/routes.mjs';
import {pageMetadata} from '../../lib/page-metadata.mjs';
import {loadEditorialContent,isEditorialAdmin} from '../../lib/editorial-store.mjs';
import {publicEditorial} from '../../lib/public-editorial.mjs';
import {knowledgeViewer,loadKnowledgePolicies} from '../../lib/knowledge-access.mjs';
import {canonicalMemberRoute} from '../../lib/member-routes.mjs';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string[]}>,searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({params}:Props){
 const path='/'+(await params).slug.join('/');
 if(isPrivate(path))return pageMetadata(path);
 const env=await runtimeEnv();
 const [content,policies]=await Promise.all([loadEditorialContent(env.DB),loadKnowledgePolicies(env.DB)]);
 const editorial=publicEditorial(content,{status:'guest'},policies);
 if(!routeMap.has(path)&&!editorial.knowledgeNodes.some(n=>path==='/answers/'+n.slug)&&!editorial.sources.some(s=>path==='/sources/'+s.id))notFound();
 return pageMetadata(path,editorial);
}
export default async function Page({params,searchParams}:Props){
 const path='/'+(await params).slug.join('/'),env=await runtimeEnv();
 if(isPrivate(path)){
  if(!routeMap.has(path))notFound();
  const user=authReady(env)?await sessionFor(env.DB,new Request('https://fitrooted.com',{headers:await headers()})):null;
  if(!user){if(path.startsWith('/admin'))notFound();redirect('/login?next='+encodeURIComponent(path));}
  if(path.startsWith('/admin')){if(!isEditorialAdmin(env,user.email))notFound();return path==='/admin/orders'?<OrderAdmin/>:<EditorialAdmin path={path}/>;}
  const legacyTarget=canonicalMemberRoute(path,await searchParams);if(legacyTarget)redirect(legacyTarget);
  return <MemberApp key={path} path={path}/>;
 }
 const request=new Request('https://fitrooted.com',{headers:await headers()});
 const knowledgeAware=path==='/ai'||path==='/knowledge'||path==='/search'||path==='/sources'||path.startsWith('/knowledge/')||path.startsWith('/answers/')||path.startsWith('/sources/');
 const user=knowledgeAware&&authReady(env)?await sessionFor(env.DB,request):null;
 const viewer=knowledgeAware?await knowledgeViewer(env.DB,user):{status:'guest'};
 const policies=await loadKnowledgePolicies(env.DB);
 const editorial=publicEditorial(await loadEditorialContent(env.DB),viewer,policies);
 if(!routeMap.has(path)&&!editorial.knowledgeNodes.some(n=>path==='/answers/'+n.slug)&&!editorial.sources.some(s=>path==='/sources/'+s.id))notFound();
 const q=(await searchParams).q;return <Site key={path} path={path} editorial={editorial} query={typeof q==='string'?q.slice(0,120):''}/>;
}
