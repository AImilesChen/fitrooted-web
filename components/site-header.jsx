'use client';
import Link from 'next/link';
import {CaretDown,List,X} from '@phosphor-icons/react';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import MySpaceMenu from './my-space-menu';
import {siteNavigation} from '../lib/site-navigation.mjs';

function HeaderAccount({account}){
 const controlled=account!==undefined,[session,setSession]=useState(controlled?account:null);
 useEffect(()=>{if(controlled){setSession(account);return;}let live=true;fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.json()).then(data=>{if(live)setSession(data);}).catch(()=>{if(live)setSession({authenticated:false});});return()=>{live=false;};},[account,controlled]);
 return <div className="header-account">{session?.authenticated?<MySpaceMenu admin={session.admin===true} csrf={session.csrf||''} onSignedOut={()=>setSession({authenticated:false})}/>:<Link href="/login" className="signin">Sign in</Link>}</div>;
}

export default function SiteHeader({account}){
 const pathname=usePathname()||'/',[open,setOpen]=useState(false),[expandedMenus,setExpandedMenus]=useState({}),header=useRef(null),menuButton=useRef(null);
 const closeDropdowns=except=>{header.current?.querySelectorAll('.site-nav-menu[open]').forEach(item=>{if(item!==except)item.open=false;});};
 useEffect(()=>{const click=event=>{if(!header.current?.contains(event.target)){setOpen(false);closeDropdowns();}},key=event=>{if(event.key==='Escape'){setOpen(false);closeDropdowns();menuButton.current?.focus();}};document.addEventListener('pointerdown',click);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',click);document.removeEventListener('keydown',key);};},[]);
 const closeAll=()=>{setOpen(false);closeDropdowns();};
 return <header className="site-header" ref={header}>
  <Link className="brand" href="/" onClick={closeAll}>FitRooted</Link>
  <button ref={menuButton} className="mobile-menu" type="button" onClick={()=>setOpen(value=>!value)} aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="primary-nav">{open?<X size={25}/>:<List size={25}/>}</button>
  <nav id="primary-nav" className={'site-primary-nav '+(open?'open':'')} aria-label="Primary navigation" onClick={event=>{if(event.target.closest('a'))closeAll();}}>
   {siteNavigation.map(section=>{const current=section.match(pathname);if(section.href)return <Link className="site-nav-direct" href={section.href} key={section.id} aria-current={current?'page':undefined}>{section.label}</Link>;const panelId='site-nav-panel-'+section.id;return <details className={'site-nav-menu site-nav-'+section.id} key={section.id} onToggle={event=>{const isOpen=event.currentTarget.open;setExpandedMenus(value=>({...value,[section.id]:isOpen}));if(isOpen)closeDropdowns(event.currentTarget);}}>
    <summary role="button" aria-expanded={expandedMenus[section.id]===true} aria-controls={panelId} aria-current={current?'page':undefined}>{section.label}<CaretDown size={15} weight="bold" aria-hidden="true"/></summary>
    <div className="site-nav-panel" id={panelId}>
     <Link className="site-nav-featured" href={section.featured.href}>{section.featured.label}</Link>
     <div className="site-nav-links">{section.items.map(item=><Link href={item.href} key={item.href}>{item.label}</Link>)}</div>
    </div>
   </details>;})}
  </nav>
  <HeaderAccount account={account}/>
 </header>;
}
