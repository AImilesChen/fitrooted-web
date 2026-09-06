import {notFound} from 'next/navigation';
import Link from 'next/link';
import Workspace from '../../../components/workspace';
import {work} from '../../../lib/design-data';
export const metadata={title:'Workspace UI review',robots:{index:false,follow:false}};
export default async function Preview({params}:{params:Promise<{slug:string[]}>}){const path='/'+(await params).slug.join('/');const admin=['/admin/content','/admin/sources','/admin/orders','/admin/support'];if(admin.includes(path))return <main className="page"><p className="notice">Restricted workflow layout only. No administrative access or real records.</p><h1>{path.split('/').pop()} review</h1><div className="panel"><h2>No records loaded</h2><p>Authorization and the relevant data service must be connected before this queue becomes available.</p><button disabled className="button">Review selected record</button></div><Link href="/">Return to FitRooted</Link></main>;if(!work.some(([p])=>p===path))notFound();return <Workspace path={path}/>}
