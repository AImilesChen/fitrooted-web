'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {STARTING_DRAFT_KEY,startingOptions,validateStartingPoint,recommendStartingPoint,readStartingDraft,writeStartingDraft} from '../lib/starting-point.mjs';
import './starting-point.css';
import {useKnowledge} from './knowledge-context';
import {contextQuestion,keepStartingContext} from '../lib/starting-context.mjs';

const steps=[
 {title:'What would you like help with?',fields:['goal']},
 {title:'What usually feels realistic?',fields:['time','setting']},
 {title:"What's making it difficult to get started?",fields:['barrier','audience']},
];
const labels={goal:'Choose one direction',time:'How much time usually feels realistic?',setting:'Where do you usually have access to?',barrier:'Your main barrier',audience:'Content scope'};
export default function StartingPoint(){
 const {knowledgeNodes,sources}=useKnowledge();
 const [values,setValues]=useState({}),[step,setStep]=useState(0),[errors,setErrors]=useState({}),[result,setResult]=useState(null),[focusVersion,setFocusVersion]=useState(0),[aiQuestion,setAiQuestion]=useState(''),[hydrated,setHydrated]=useState(false),[carriedGoal,setCarriedGoal]=useState(false);
 const heading=useRef(null),errorRef=useRef(null),mounted=useRef(false);
 useEffect(()=>{try{const raw=sessionStorage.getItem('fitrooted:starting-goal');sessionStorage.removeItem('fitrooted:starting-goal');const saved=raw?JSON.parse(raw):null;if(saved&&Date.now()-saved.at>=0&&Date.now()-saved.at<60000&&startingOptions.goal.some(([id])=>id===saved.goal)){setValues({goal:saved.goal});setCarriedGoal(true);sessionStorage.removeItem(STARTING_DRAFT_KEY);}else{const draft=readStartingDraft(sessionStorage);if(draft){setValues(draft.values);setStep(draft.step);if(draft.showResult){const restored=recommendStartingPoint(draft.values,{nodes:knowledgeNodes,sources});setResult(restored);if(restored.status==='ready')setAiQuestion(contextQuestion(draft.values,restored.primary));}}}}catch{}setHydrated(true);},[knowledgeNodes,sources]);
 useEffect(()=>{if(!hydrated)return;writeStartingDraft(sessionStorage,{values,step,showResult:result?.status==='ready'});},[hydrated,step,values,result]);
 useEffect(()=>{if(mounted.current){(Object.keys(errors).length?errorRef:heading).current?.focus();}else mounted.current=true;},[step,result,focusVersion,errors]);
 const current=steps[step];
 function next(event){event.preventDefault();const all=validateStartingPoint(values),found=Object.fromEntries(current.fields.filter(key=>all[key]).map(key=>[key,all[key]]));if(Object.keys(found).length){setErrors(found);setFocusVersion(v=>v+1);return;}setErrors({});if(step<steps.length-1)setStep(step+1);else{const matched=recommendStartingPoint(values,{nodes:knowledgeNodes,sources});setResult(matched);setAiQuestion(matched.status==='ready'?contextQuestion(values,matched.primary):'');}}
 function editChoice(key){setResult(null);setStep(key==='goal'?0:key==='time'||key==='setting'?1:2);setFocusVersion(v=>v+1);}
 function reset(){setCarriedGoal(false);setValues({});setErrors({});setResult(null);setStep(0);setAiQuestion('');try{sessionStorage.removeItem(STARTING_DRAFT_KEY);}catch{}setFocusVersion(v=>v+1);}
 if(!hydrated)return <section className="starting-point sp-restoring" aria-labelledby="sp-restoring-title"><Link className="sp-back" href="/">← Back to FitRooted</Link><span className="eyebrow">FREE · NO ACCOUNT NEEDED</span><div role="status"><span className="sp-restoring-mark" aria-hidden="true"/><h1 id="sp-restoring-title">Restoring your starting point…</h1><p className="lead">Checking your saved choices and currently available answers.</p></div></section>;
 return <section className={'starting-point'+(result?.status==='ready'?' is-result':'')}>
  <Link className="sp-back" href="/">← Back to FitRooted</Link>
  <span className="eyebrow">FREE · NO ACCOUNT NEEDED</span>
  <h1 ref={heading} tabIndex={-1}>{result?'Your starting point':'Not sure where to start?'}</h1>
  <p className="lead">{result?'Review the match, read the checked answer and choose what to do next.':"Answer 3 quick questions. We'll point you to one useful answer and a practical next step."}</p>
  {!result?<>
   <ul className="sp-assurances" aria-label="About this guide"><li>About 1 minute</li><li>No body or medical details</li><li>Based on FitRooted knowledge</li></ul>
   {carriedGoal&&<p className="sp-selected-goal"><strong>Selected from the homepage:</strong> {startingOptions.goal.find(([id])=>id===values.goal)?.[1]} <button type="button" className="sp-text-button" onClick={()=>{setCarriedGoal(false);setValues({...values,goal:undefined});setStep(0);setErrors({});}}>Change</button></p>}
   <div className="sp-progress"><p>Step {step+1} of 3</p><progress max="3" value={step+1}>Step {step+1} of 3</progress></div>
   <form onSubmit={next} noValidate>
    <h2>{current.title}</h2>
    {Object.keys(errors).length>0&&<p className="sp-error" role="alert" ref={errorRef} tabIndex={-1}>Choose an option for {Object.keys(errors).map(key=>labels[key].toLowerCase()).join(' and ')} to continue.</p>}
    {current.fields.map(key=><fieldset key={key} aria-describedby={errors[key]?`sp-error-${key}`:key==='audience'?'sp-scope-note':undefined}>
     <legend>{labels[key]}</legend>
     {key==='audience'&&<p id="sp-scope-note" className="sp-field-note">FitRooted’s general fitness starting content is written mainly for adults 18–64.</p>}
     <div className={'sp-options sp-options-'+key}>{startingOptions[key].map(([id,label,description])=><label key={id} className={values[key]===id?'selected':''}><input type="radio" name={key} value={id} checked={values[key]===id} onChange={()=>setValues({...values,[key]:id})}/><span><strong>{label}</strong><small>{description}</small></span></label>)}</div>
     {errors[key]&&<p id={`sp-error-${key}`} className="sp-error">{errors[key]}</p>}
    </fieldset>)}
    <p className="fine">Your choices stay in this browser tab. They are not saved to your account unless you later choose to continue with them.</p>
    <div className="sp-controls">{step>0&&<button type="button" className="button secondary" onClick={()=>{setErrors({});setStep(step-1);}}>Back</button>}<button className="button" type="submit">{step===2?'Show my starting point':'Continue →'}</button></div>
    <p className="sp-browse"><Link href="/knowledge">Browse the knowledge library instead →</Link></p>
   </form>
  </>:result.status==='ready'?<>
   <div className="sp-result-head"><h2>Your choices</h2><p>Select a choice to edit it.</p></div>
   <ul className="sp-summary" aria-label="Your choices">{result.summary.map(item=><li key={item.key}><button type="button" onClick={()=>editChoice(item.key)}><span>{item.label}</span><small>Edit</small></button></li>)}</ul>
   <article className="sp-primary-answer">
    <span className="eyebrow">START HERE · CHECKED ANSWER</span>
    <p className="sp-topic">{result.primary.topicLabel}</p>
    <h2>{result.primary.title}</h2>
    <p className="sp-primary-description">{result.primary.description}</p>
    <p className="sp-answer-meta"><span>{result.primary.readingMinutes} min read</span><span>{result.primary.sourceCount} checked {result.primary.sourceCount===1?'source':'sources'}</span></p>
    <div className="sp-answer-actions"><Link className="button" href={result.primary.href}>Read the answer</Link><Link href={result.primary.sourceHref}>Check the sources →</Link></div>
   </article>
   <div className="sp-result-columns">
    <section className="sp-fit-reasons"><h2>Why you’re seeing this</h2><ul>{result.explanation.map(item=><li key={item.key} className={item.matched?'is-match':''}><strong>{item.label}</strong><span>{item.matched?'Matches this answer':'Considered in the ranking'}</span></li>)}</ul><p className="fine">{result.method}</p></section>
    <section className="sp-next-step"><span className="eyebrow">ONE THING TO DO NEXT</span><h2>A practical next step</h2><p>{result.primary.nextStep}</p><p className="fine">This comes from the checked answer. Reading it is not recorded as completed exercise.</p></section>
   </div>
   <section className="sp-related"><span className="eyebrow">KEEP EXPLORING</span><h2>Related questions</h2><div className="sp-related-grid">{result.related.map(item=><article className="sp-related-card" key={item.slug}><p className="sp-topic">{item.topicLabel}</p><h3><Link href={item.href}>{item.title}</Link></h3><p className="sp-answer-meta"><span>{item.readingMinutes} min read</span><span>{item.sourceCount} checked {item.sourceCount===1?'source':'sources'}</span></p><Link href={item.href}>Read question →</Link></article>)}</div></section>
   <p className="sp-note">{result.limits} This match is based only on the choices shown above and is not an individual prescription. <Link href="/methodology">How we check sources</Link>.</p>
   <section className="sp-result-ai"><span className="eyebrow">OPTIONAL FOLLOW-UP</span><h2>Ask FitRooted AI about this answer</h2><p>The draft includes your four general choices and the recommended answer. The assistant also carries the answer’s checked sources and related knowledge.</p><label htmlFor="sp-ai-question">Review or edit your question</label><textarea id="sp-ai-question" value={aiQuestion} onChange={event=>setAiQuestion(event.target.value.slice(0,1200))} minLength={3} maxLength={1200} rows={6}/><p className="fine">{aiQuestion.length} of 1,200 characters. Nothing is sent until you open the assistant, review the draft and press Ask AI there.</p><button className="button" disabled={aiQuestion.trim().length<3} onClick={()=>{const question=aiQuestion.trim();keepStartingContext(sessionStorage,question,result.primary.slug);window.dispatchEvent(new CustomEvent('fitrooted:ask',{detail:{slug:result.primary.slug,question}}));}}>Review in FitRooted AI</button></section>
   <div className="sp-controls"><button className="button secondary" onClick={()=>editChoice('goal')}>Edit all choices</button><button className="sp-text-button" onClick={reset}>Start over</button></div>
  </>:<div className="sp-unavailable"><p role="status">{result.message||'Please review your choices and try again.'}</p><Link className="button" href={result.browseHref||'/knowledge'}>Browse Knowledge</Link><button className="sp-text-button" onClick={()=>{setResult(null);setStep(2);}}>Edit choices</button></div>}
 </section>;
}
