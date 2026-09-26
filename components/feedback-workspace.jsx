'use client';
import {useState} from 'react';
import {Bug,ChatCircleDots,CheckCircle,Lightbulb} from '@phosphor-icons/react';
import Link from 'next/link';

const categories={suggestion:'Suggestion',bug:'Bug',content:'Content issue',other:'Other'};
const areas={my_fitrooted:'My FitRooted overview',progress:'My Progress',library:'My Library',account:'Account',knowledge:'Knowledge or an article',shop:'Shop or a purchased Kit',other:'Another part of FitRooted'};
const statuses={open:'Received',in_review:'Under review',resolved:'Resolved',dismissed:'Closed'};
const dateLabel=value=>new Date(value).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});

export default function FeedbackWorkspace({items=[],busy=false,onSubmit}){
 const [category,setCategory]=useState('suggestion'),[area,setArea]=useState('my_fitrooted'),[message,setMessage]=useState(''),[sent,setSent]=useState(false);
 async function submit(event){event.preventDefault();setSent(false);if(await onSubmit({category,area,message:message.trim()})){setMessage('');setSent(true);}}
 return <section className="feedback-workspace">
  <header className="feedback-hero"><div><p className="eyebrow">HELP IMPROVE FITROOTED</p><h1>Tell us what would make this work better.</h1><p>Send a suggestion, report a bug or flag content that needs attention. Your message goes to the FitRooted review queue; it does not use an AI task.</p></div><ChatCircleDots size={72} aria-hidden="true"/></header>
  <div className="feedback-layout">
   <form className="feedback-form" onSubmit={submit}>
    <h2>Send feedback</h2><p>Choose the closest option so it reaches the right review.</p>
    <div className="feedback-choice-grid" role="group" aria-label="Feedback type">{Object.entries(categories).map(([value,label])=><label key={value} className={category===value?'selected':''}><input type="radio" name="feedback-category" value={value} checked={category===value} onChange={()=>setCategory(value)}/>{value==='bug'?<Bug/>:<Lightbulb/>}<span><strong>{label}</strong><small>{value==='suggestion'?'An idea or improvement':value==='bug'?'Something did not work':value==='content'?'An answer is unclear or incomplete':'Anything else you want to tell us'}</small></span></label>)}</div>
    <label htmlFor="feedback-area">Where did this happen?</label><select id="feedback-area" value={area} onChange={event=>setArea(event.target.value)}>{Object.entries(areas).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
    <label htmlFor="feedback-message">What happened, or what would you like to improve?</label><textarea id="feedback-message" minLength={10} maxLength={2000} required value={message} onChange={event=>setMessage(event.target.value)} placeholder="For a bug, tell us what you tried, what you expected and what happened instead."/>
    <div className="feedback-form-footer"><p>{message.length} / 2,000</p><button className="button" disabled={busy||message.trim().length<10}>{busy?'Sending…':'Send feedback'}</button></div>
    <p className="feedback-privacy">Please do not include symptoms, medical records, medication, body measurements, passwords or payment details. This feedback is linked to your account so you can see its status.</p>
    {sent&&<p className="notice" role="status"><CheckCircle/> Thank you — your feedback has been received.</p>}
   </form>
   <aside className="feedback-expectation"><p className="eyebrow">WHAT HAPPENS NEXT</p><ol><li><strong>Received</strong><span>Your message is saved in the review queue.</span></li><li><strong>Reviewed</strong><span>We reproduce the problem or assess the suggestion.</span></li><li><strong>Updated</strong><span>The status and any response appear below.</span></li></ol><p>Feedback is not live chat. If you need help with billing or account access, use <Link href="/contact">Contact</Link>.</p></aside>
  </div>
  <section className="feedback-history"><p className="eyebrow">YOUR FEEDBACK</p><h2>Messages and status</h2>{items.length?<div className="feedback-list">{items.map(item=><article key={item.id}><div><span className={`feedback-status ${item.status}`}>{statuses[item.status]||item.status}</span><small>{dateLabel(item.created_at)}</small></div><h3>{categories[item.category]} · {areas[item.area]}</h3><p className="preserve-text">{item.message}</p>{item.resolution&&<blockquote><strong>FitRooted response</strong><p>{item.resolution}</p></blockquote>}</article>)}</div>:<p>You have not sent any feedback yet. New messages will appear here after you submit them.</p>}</section>
 </section>;
}
