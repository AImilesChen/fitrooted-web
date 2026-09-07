import {notFound,redirect} from 'next/navigation';
import Site from '../../components/site';
import MemberApp from '../../components/member-app';
import {headers} from 'next/headers';
import {runtimeEnv} from '../../lib/runtime-env.mjs';
import {sessionFor} from '../../lib/member-store.mjs';
import {authReady} from '../../lib/google-auth.mjs';
import {routeMap,isPrivate} from '../../lib/routes.mjs';
import {pageMetadata} from '../../lib/page-metadata.mjs';
type Props={params:Promise<{slug:string[]}>,searchParams:Promise<{q?:string|string[]}>};
export async function generateMetadata({params}:Props){const path='/'+(await params).slug.join('/');return pageMetadata(path)}
export default async function Page({params,searchParams}:Props){const path='/'+(await params).slug.join('/');if(!routeMap.has(path))notFound();if(isPrivate(path)){if(path.startsWith('/admin'))notFound();const env=await runtimeEnv();const user=authReady(env)?await sessionFor(env.DB,new Request('https://fitrooted.com',{headers:await headers()})):null;if(!user)redirect('/login?next='+encodeURIComponent(path));return <MemberApp path={path}/>;}const q=(await searchParams).q;return <Site key={path} path={path} query={typeof q==='string'?q.slice(0,120):''}/>}
