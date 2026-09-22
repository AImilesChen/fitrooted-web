'use client';
import Link from 'next/link';
import {useRef} from 'react';
import {usePathname} from 'next/navigation';
export default function MySpaceMenu({admin=false}){
 const menu=useRef(null),pathname=usePathname();
 const links=[['/app','Overview'],['/app/progress','My Progress'],['/app/library','My Library'],['/app/account','Account']];
 return <details ref={menu} className="my-space-menu" onKeyDown={e=>{if(e.key==='Escape'){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))menu.current.open=false;}}><summary>My FitRooted</summary><div className="my-space-links" onClick={e=>{if(e.target.closest('a'))menu.current.open=false;}}>{links.map(([href,title],index)=><Link href={href} key={href} aria-current={pathname===href?'page':undefined} className={index===3?'my-space-account-link':undefined}>{title}</Link>)}{admin&&<><span>Site management</span><Link href="/admin/content">Content &amp; sources</Link><Link href="/admin/support">Feedback queue</Link><Link href="/admin/orders">Orders &amp; requests</Link></>}</div></details>;
}
