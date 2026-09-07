"use client";
import {useState} from 'react';
import Link from 'next/link';
import ServiceNotice from '../../../components/service-notice';
import {serviceStates} from '../../../lib/service-errors.mjs';
export default function States(){
  const [state,setState]=useState('unavailable');
  return <main className="page narrow"><Link href="/" className="brand">FitRooted</Link><div className="intro"><span className="eyebrow">UI REVIEW ONLY</span><h1>When things do not go to plan.</h1><p>Inspect interface states. This page does not make requests, create an account, charge a payment or generate an answer.</p></div><label className="state-select">Choose a state<select value={state} onChange={e=>setState(e.target.value)}>{Object.entries(serviceStates).map(([code,item])=><option key={code} value={code}>{item.title}</option>)}</select></label><ServiceNotice key={state} state={state}/><Link href="/preview/app">Review the account layouts</Link></main>;
}
