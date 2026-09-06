import {notFound,redirect} from 'next/navigation';
import Site from '../../components/site';
import {routeMap,isPrivate,canonical} from '../../lib/routes.mjs';
type Props={params:Promise<{slug:string[]}>,searchParams:Promise<{q?:string|string[]}>};
export async function generateMetadata({params}:Props){const path='/'+(await params).slug.join('/');return {title:routeMap.get(path)||'Page not found',alternates:{canonical:canonical(path)}}}
export default async function Page({params,searchParams}:Props){const path='/'+(await params).slug.join('/');if(!routeMap.has(path))notFound();if(isPrivate(path))redirect('/login?next='+encodeURIComponent(path));const q=(await searchParams).q;return <Site key={path} path={path} query={typeof q==='string'?q.slice(0,120):''}/>}
