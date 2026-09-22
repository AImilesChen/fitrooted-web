'use client';
import {useEffect,useState,useRef} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {eligible,readConsent,writeConsent,startAnalytics,stopAnalytics} from '../lib/analytics.mjs';

export default function AnalyticsConsent(){
  const pathname=usePathname();
  const [choice,setChoice]=useState(null);
  const [open,setOpen]=useState(false);
  const [ready,setReady]=useState(false);
  const panel=useRef(null);
  function storageStore(){try{return window.localStorage;}catch{return {getItem:()=>null,setItem:()=>{}};}}
  useEffect(()=>{
    const saved=readConsent(storageStore());
    setChoice(saved);setReady(true);setOpen(saved===null && eligible(window.location));
    startAnalytics(window,document,saved===true);
    // A full document navigation prevents a loaded vendor from surviving into private routes.
    const navigate=(event)=>{
      if(!window.__fitrootedAnalytics || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
      const link=event.target.closest?.('a[href]');
      if(!link || link.target || link.hasAttribute('download'))return;
      const url=new URL(link.href,window.location.href);
      if(url.origin!==window.location.origin || (url.pathname===window.location.pathname && url.hash))return;
      event.preventDefault();event.stopPropagation();window.location.assign(url.href);
    };
    const storage=()=>{if(readConsent(storageStore())!==true && window.__fitrootedAnalytics){stopAnalytics(window,document);window.location.reload();}};
    const openChoices=()=>setOpen(true);
    document.addEventListener('click',navigate,true);window.addEventListener('storage',storage);window.addEventListener('fitrooted:privacy-choices',openChoices);
    return ()=>{document.removeEventListener('click',navigate,true);window.removeEventListener('storage',storage);window.removeEventListener('fitrooted:privacy-choices',openChoices);};
  },[pathname]);
  useEffect(()=>{if(open)panel.current?.focus();},[open]);
  function choose(allowed){
    writeConsent(storageStore(),allowed);setChoice(allowed);setOpen(false);
    if(allowed)startAnalytics(window,document,true);
    else {stopAnalytics(window,document);if(window.__fitrootedAnalytics)window.location.reload();}
  }
  return <>{ready&&<button className="analytics-settings" onClick={()=>setOpen(true)}>Privacy choices</button>}{open&&<section ref={panel} tabIndex={-1} className="analytics-consent" aria-label="Analytics privacy choices">
    <h2>Your privacy choices</h2><p>Allow Google Analytics (cookies) and Plausible, hosted at plausible.shipsolo.io, to measure visits and engagement on selected public pages? Optional analytics stays off until you agree. We do not use it on account, chat or health-record pages. Cloudflare provides separate basic traffic measurements.</p>
    <p>You can change your choice here at any time. <Link href="/cookies">Read our cookie notice</Link>.</p>
    <div className="actions"><button className="button secondary" onClick={()=>choose(false)}>Reject optional</button><button className="button secondary" onClick={()=>choose(true)}>Allow analytics</button>{choice!==null&&<button className="button secondary" onClick={()=>setOpen(false)}>Close</button>}</div>
  </section>}</>;
}
