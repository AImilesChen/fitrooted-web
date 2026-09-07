"use client";
import {useRef,useState,useEffect} from 'react';
import ServiceNotice from './service-notice';

const settings={
  profile:{title:'Review your optional context',label:'Available days per week',value:'2',type:'number',min:0,max:7,review:'Review context',action:'Confirm context',note:'Confirming context does not use an AI task.'},
  logs:{title:'Record an activity',label:'Duration in minutes',value:'20',type:'number',min:1,max:1440,review:'Review record',action:'Save record',note:'Manual records do not use an AI task.'},
  plan:{title:'Consider a plan suggestion',label:'What would you like to understand?',value:'How can I fit training into two days?',review:'Review request',action:'Request suggestion',note:'A successfully delivered suggestion uses one AI task. Confirming it later does not.'},
  chat:{title:'One question at a time',label:'Your question',value:'What should I consider before starting strength training?',review:'Review question',action:'Send question',note:'One complete answer uses one AI task. Failed requests do not consume your allowance.'},
  reviews:{title:'Your week, in context',label:'A question for your weekly review',value:'What made this week easier to manage?',review:'Review request',action:'Request weekly review',note:'A successfully delivered weekly review uses one AI task.'},
  billing:{title:'Manage renewal',label:'Action',value:'Cancel the next AI renewal',review:'Review cancellation',action:'Confirm cancellation request',note:'Cancellation stops a future renewal after provider confirmation. Separately purchased PDFs are unaffected.'},
  downloads:{title:'Access your guide',label:'Action',value:'Request a fresh download link',review:'Review download request',action:'Request link',note:'The service must verify your purchase before issuing a short-lived download link.'},
  settings:{title:'Your data, your choices',label:'Action',value:'Export my data',review:'Review data request',action:'Submit data request',note:'Account data controls do not require an active paid subscription.'},
};
export default function FlowPreview({mode}){
  const config=settings[mode];const [value,setValue]=useState(config.value);const [details,setDetails]=useState(mode==='logs'?{Activity:'Walking',Date:'2026-09-07'}:mode==='profile'?{Experience:'New to strength training',Equipment:'Dumbbells'}:{});const [stage,setStage]=useState('edit');const [error,setError]=useState('');const heading=useRef(null);
  useEffect(()=>{if(stage!=='edit')heading.current?.focus();},[stage]);
  function review(e){e.preventDefault();if(!value.trim()||Object.values(details).some(v=>!v.trim())){setError('Complete the sample fields before reviewing.');return;}if(config.type==='number'&&(!Number.isInteger(Number(value))||Number(value)<config.min||Number(value)>config.max)){setError(`Use a whole number from ${config.min} to ${config.max}.`);return;}setError('');setStage('review');}
  return <section className="panel flow-preview" aria-label="Interactive workflow preview">
    <p className="eyebrow">INTERACTIVE UI SAMPLE</p><h2 ref={heading} tabIndex={-1}>{stage==='edit'?config.title:stage==='review'?'Check before continuing':'Service connection required'}</h2>
    <p className="fine">Sample values only. Edits stay in this page until you leave. No information is sent or saved; do not enter personal health details.</p>
    {stage==='edit'?<form onSubmit={review} className="form" noValidate>{['billing','downloads'].includes(mode)?<p>{config.label}</p>:<label htmlFor="flow-value">{config.label}</label>}
      {mode==='settings'?<select id="flow-value" value={value} onChange={e=>setValue(e.target.value)}><option>Export my data</option><option>Withdraw optional data consent</option><option>Delete my account</option></select>:
      ['billing','downloads'].includes(mode)?<p id="flow-value">{value}</p>:<input id="flow-value" type={config.type||'text'} min={config.min} max={config.max} step={config.type==='number'?1:undefined} value={value} onChange={e=>setValue(e.target.value)} maxLength={500} aria-invalid={!!error} aria-describedby={error?'flow-error':'flow-note'}/>}
      {Object.entries(details).map(([label,text])=><label key={label}>{label}<input type={label==='Date'?'date':'text'} value={text} maxLength={120} onChange={e=>setDetails({...details,[label]:e.target.value})}/></label>)}
      {mode==='profile'&&<p className="fine">These preferences do not require medical details. Optional health-data consent will be a separate choice in the live service.</p>}
      {error&&<p id="flow-error" role="alert">{error}</p>}<p id="flow-note">{config.note}</p><button className="button" type="submit">{config.review}</button></form>:
      <><dl><dt>{config.label}</dt><dd className="flow-value">{value}</dd>{Object.entries(details).map(([label,text])=><div key={label}><dt>{label}</dt><dd className="flow-value">{text}</dd></div>)}</dl><p>{config.note}</p>
      {value==='Delete my account'&&<p className="notice">In the live service, deletion requires identity verification and a clear explanation of what is deleted and what must be retained. This sample deletes nothing.</p>}
      {stage==='review'?<div className="actions"><button className="button secondary" onClick={()=>setStage('edit')}>Back to edit</button><button className="button" onClick={()=>setStage('unavailable')}>{config.action} — UI sample</button></div>:<><ServiceNotice state="unavailable"/><button className="button secondary" onClick={()=>setStage('edit')}>Return to draft</button></>}
      </>}
  </section>;
}
