'use client';
import Link from 'next/link';
import {startingOptions} from '../lib/starting-point.mjs';

function carry(goal){try{sessionStorage.setItem('fitrooted:starting-goal',JSON.stringify({goal,at:Date.now()}));}catch{/* The full form remains usable when browser storage is unavailable. */}}
export default function HomeStartingGoals(){
 return <section id="choose-goal" className="home-starting-goals" aria-labelledby="goal-title">
  <div><span className="eyebrow">START HERE · FREE · NO ACCOUNT NEEDED</span><h2 id="goal-title">What would you like to work on?</h2><p>Choose a goal. Then tell us about your time and what gets in your way. Find an answer, a small first step and the source behind it.</p><Link className="goal-browse" href="/knowledge">Prefer to explore? Browse all answers →</Link></div>
  <div className="home-goal-options">{startingOptions.goal.map(([id,label])=><Link key={id} href="/start" onClick={()=>carry(id)}><span>{label}</span><span aria-hidden="true">→</span></Link>)}</div>
 </section>;
}
