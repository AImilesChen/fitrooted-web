import {notFound,redirect} from 'next/navigation';
import Site from '../../components/site';
import {routeMap,isPrivate} from '../../lib/routes.mjs';
import {pageMetadata} from '../../lib/page-metadata.mjs';
type Props={params:Promise<{slug:string[]}>,searchParams:Promise<{q?:string|string[]}>};
export async function generateMetadata({params}:Props){const path='/'+(await params).slug.join('/');return pageMetadata(path)}
export default async function Page({params,searchParams}:Props){const path='/'+(await params).slug.join('/');if(!routeMap.has(path))notFound();if(isPrivate(path))redirect('/login?next='+encodeURIComponent(path));const q=(await searchParams).q;return <Site key={path} path={path} query={typeof q==='string'?q.slice(0,120):''}/>}
