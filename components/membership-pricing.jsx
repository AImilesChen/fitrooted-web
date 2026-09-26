'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,BookOpen,Brain,CalendarCheck,CheckCircle,Path,ShieldCheck,Storefront} from '@phosphor-icons/react';
import {accountFeatures,membershipBenefits,membershipPlans} from '../lib/membership-offer.mjs';
import {membershipReturnPath,prepareMembershipCheckout} from '../lib/membership-checkout-client.mjs';
import './membership-pricing.css';

const icons={knowledge:BookOpen,coach:Brain,plan:Path,review:CalendarCheck,kits:Storefront};
const pendingKey='fitrooted-pricing-checkout-plan';
const displayedPlans=['free','standard','plus'].map(id=>membershipPlans.find(plan=>plan.id===id));

export default function MembershipPricing(){
 const [busyPlan,setBusyPlan]=useState(''),[error,setError]=useState(''),[existing,setExisting]=useState(false),[checkoutState,setCheckoutState]=useState('checking'),[pendingPlan,setPendingPlan]=useState('');
 const opening=useRef(false);
 const choose=useCallback(async plan=>{
  if(opening.current)return;
  opening.current=true;setBusyPlan(plan);setError('');setExisting(false);setPendingPlan('');
  try{
   const result=await prepareMembershipCheckout(plan);
   if(result.type==='login'||result.type==='setup'){
    sessionStorage.setItem(pendingKey,plan);
    if(result.type==='setup')sessionStorage.setItem('fitrooted-login-return',membershipReturnPath(plan));
    window.location.assign(result.path);return;
   }
   sessionStorage.removeItem(pendingKey);
   if(result.type==='existing'){setExisting(true);return;}
   window.location.assign(result.url);
  }catch(cause){setError(cause instanceof TypeError?'Connection interrupted. Please try again.':cause.message||'Checkout is temporarily unavailable. Please try again.');}
  finally{opening.current=false;setBusyPlan('');}
 },[]);
 useEffect(()=>{
  try{
   const plan=new URLSearchParams(window.location.search).get('plan');
   if(membershipReturnPath(plan)&&sessionStorage.getItem(pendingKey)===plan){
    sessionStorage.removeItem(pendingKey);
    setPendingPlan(plan);
   }
  }catch{}
 },[]);
 useEffect(()=>{let active=true;fetch('/api/capabilities',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(result=>{if(active)setCheckoutState(result?.payments===true&&result?.payment_test===true?'test':'unavailable');}).catch(()=>{if(active)setCheckoutState('unavailable');});return()=>{active=false;};},[]);

 return <div className="membership-page">
  <section className="membership-hero">
   <div><span className="eyebrow">FITROOTED MEMBERSHIP</span><h1>Read deeper.<br/>Keep going.</h1><p>Complete Knowledge, AI Coach and practical planning in one membership. Choose by how often you expect to use AI.</p><div><a className="button" href="#membership-plans-title">Compare plans <ArrowRight/></a><Link href="/knowledge">Explore free Knowledge</Link></div></div>
   <aside><span>ONE CONNECTED SYSTEM</span>{['READ','ASK','PLAN','REVIEW'].map((step,index)=><div key={step}><b>{String(index+1).padStart(2,'0')}</b><strong>{step}</strong></div>)}</aside>
  </section>

  <section className="membership-plans" aria-labelledby="membership-plans-title"><header><span className="eyebrow">CHOOSE YOUR PLAN</span><h2 id="membership-plans-title">Same complete system. Choose your AI allowance.</h2><p>Standard and Plus include the same member features. Select a plan here to continue to checkout.</p><p className="membership-checkout-status" role="status">{checkoutState==='test'?<><strong>Stripe test checkout:</strong> No real charge is made. Use a test card, never your personal card. Test access is not a paid Live subscription.</>:checkoutState==='checking'?'Checking checkout availability…':'Checkout is temporarily unavailable. You can still compare the plans and use the free account.'}</p></header>
   {(error||existing||pendingPlan)&&<div className="membership-checkout-status" role={error?'alert':'status'}>{error&&<p>{error}</p>}{existing&&<p>You already have a subscription or an open checkout. <Link href="/app/account?tab=membership">Review Membership in your account →</Link></p>}{pendingPlan&&<p>You returned from sign-in. Review the test-mode notice above, then choose {pendingPlan==='plus'?'Plus':'Standard'} again if you want to continue.</p>}</div>}
   <div className="membership-plan-grid">{displayedPlans.map(plan=><article className={`plan-${plan.id}${plan.id==='standard'?' is-featured':''}`} key={plan.id}>{plan.id==='standard'&&<strong className="membership-recommendation">BEST PLACE TO START</strong>}<span className="eyebrow">{plan.name}</span><p className="membership-price">{plan.price}<small>{plan.period}</small></p><h3>{plan.description}</h3><p className="membership-audience">{plan.audience}</p><div className="membership-task-note"><strong>{plan.taskLimit} AI tasks</strong><span>{plan.id==='free'?'plus one Weekly AI Review':`per ${plan.taskPeriod}`}</span>{plan.usageHint&&<small>{plan.usageHint}</small>}</div>
    <ul>{plan.id==='free'?<><li><CheckCircle/><span><strong>Three complete member Knowledge samples</strong><small>Read the full answer, practical steps and sources.</small></span></li><li><CheckCircle/><span><strong>Five lifetime AI tasks</strong><small>Use them for questions or record previews.</small></span></li><li><CheckCircle/><span><strong>One Weekly AI Review</strong><small>Inspect one reviewable plan adjustment.</small></span></li><li><CheckCircle/><span><strong>Account tools remain available</strong><small>Save Knowledge and keep manual records.</small></span></li></>:membershipBenefits.map(benefit=><li key={benefit.id}><CheckCircle/><span><strong>{benefit.label}</strong><small>{benefit.planCopy}</small></span></li>)}</ul>
    {plan.id!=='free'&&<small className="membership-checkout-note">Monthly renewal can be managed or cancelled in your account.</small>}
    {plan.id==='free'?<Link className="button secondary" href={plan.href}>{plan.cta} <ArrowRight/></Link>:<button className={'button '+(plan.id==='standard'?'':'secondary')} type="button" disabled={!!busyPlan||checkoutState!=='test'} onClick={()=>choose(plan.id)}>{busyPlan===plan.id?'Opening checkout…':`Open ${plan.name} test checkout`} <ArrowRight/></button>}
   </article>)}</div>
  </section>

  <section className="membership-system" aria-labelledby="membership-system-title"><header><span className="eyebrow">ONE CONNECTED SYSTEM</span><h2 id="membership-system-title">What Membership opens</h2><p>Membership opens complete Knowledge and ongoing AI-supported planning. Standard and Plus have the same features; the task allowance controls how often you use AI.</p></header><div>{membershipBenefits.map(benefit=>{const Icon=icons[benefit.id];return <article key={benefit.id}><Icon size={38} weight="duotone"/><h3>{benefit.label}</h3><p>{benefit.description}</p></article>;})}</div></section>
  <section className="membership-foundation" aria-labelledby="membership-foundation-title"><div><span className="eyebrow">INCLUDED WITH EVERY ACCOUNT</span><h2 id="membership-foundation-title">Your records do not disappear behind Membership.</h2><p>These account tools remain available without an active subscription.</p></div><ul>{accountFeatures.map(feature=><li key={feature}><CheckCircle size={22}/>{feature}</li>)}</ul></section>
  <section className="membership-counts"><div><span className="eyebrow">USAGE DETAILS</span><h2>What uses an AI task?</h2><p>During the free experience, completed AI answers and record previews use the five general tasks; one Weekly AI Review is separate. For members, answers, previews and reviews all use the monthly allowance. Each follow-up is a separate task. Failed, blocked and cancelled requests do not use an allowance.</p><p>Reading Knowledge, saving articles, manual planning, activity records and viewing history do not use AI tasks. Both paid plans have a 30-task UTC daily limit, one generation at a time and no rollover.</p></div><aside><ShieldCheck size={42} weight="duotone"/><strong>Your decision remains yours.</strong><p>Knowledge next steps save as drafts. Plan changes and weekly review suggestions require your confirmation before they become saved context.</p></aside></section>
  <section className="membership-kits"><div><span className="eyebrow">SEPARATE ONE-TIME PRODUCTS</span><h2>Digital Kits are yours to keep.</h2><p>A Kit purchase includes its listed files and private downloads. Membership adds AI support for sections in a Kit you own, but it does not unlock Shop files. Cancelling Membership does not remove a purchased Kit.</p></div><Link className="button secondary" href="/guides">Browse Digital Shop</Link></section>
 </div>;
}
