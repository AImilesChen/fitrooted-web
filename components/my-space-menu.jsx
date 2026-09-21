'use client';
import Link from 'next/link';
import {useRef} from 'react';
export default function MySpaceMenu({admin=false}){
 const menu=useRef(null);
 return <details ref={menu} className="my-space-menu" onKeyDown={e=>{if(e.key==='Escape'){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))menu.current.open=false;}}><summary>My space</summary><div className="my-space-links" onClick={e=>{if(e.target.closest('a'))menu.current.open=false;}}><span>Your plans, records and purchases</span>{[['/app','Dashboard'],['/app/knowledge','My Knowledge'],['/app/plan','My plan'],['/knowledge/chinese-wellness/meals','My meal menus'],['/app/logs','Activity log'],['/app/reviews','Weekly review'],['/account/downloads','My library'],['/account/billing','Membership'],['/account/settings','Account settings']].map(([href,title])=><Link href={href} key={href}>{title}</Link>)}{admin&&<><span>Site management</span><Link href="/admin/content">Content &amp; sources</Link><Link href="/admin/support">Feedback queue</Link><Link href="/admin/orders">Orders &amp; requests</Link></>}</div></details>;
}
