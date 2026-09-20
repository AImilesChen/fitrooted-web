'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowCounterClockwise,ArrowRight,BellRinging,BookOpen,Check,CheckCircle,Clock,MinusCircle,MoonStars,Pause,PencilSimple,Play,Trash,WarningCircle} from '@phosphor-icons/react';
import {useKnowledge} from './knowledge-context';
import {base} from './wellness';
import {wellnessActions} from '../lib/wellness.mjs';
import {wellnessCollections,wellnessPreviews} from '../lib/wellness-directions.mjs';

const routinePath=base+'/routines';
const routineChoices={
 'evening-cue':{eyebrow:'EVENING RESET',summary:'Close the day with a short sequence and make tomorrow easier to begin.',trigger:'At a regular point before bed',defaultTrigger:'after_event:before-bed',Icon:MoonStars},
 'desk-cue':{eyebrow:'WORKDAY PROMPT',summary:'Attach a familiar movement reminder to a transition already in your day.',trigger:'After finishing a work task',defaultTrigger:'after_event:finish-task',Icon:BellRinging}
};
const triggerLabels={'after-dinner':'After dinner','before-bed':'Before bed','finish-task':'After finishing a work task','lunch-break':'Around a lunch break'};
const triggerOptions={
 'evening-cue':[['after_event:before-bed','Before bed'],['after_event:after-dinner','After dinner'],['time:21:00','At a specific time'],['now:','When I choose Start']],
 'desk-cue':[['after_event:finish-task','After finishing a work task'],['after_event:lunch-break','Around a lunch break'],['time:15:00','At a specific time'],['now:','When I choose Start']]
};
const emptyRun=steps=>steps.map(()=> 'pending');
const freshId=()=>crypto.randomUUID();
const splitTrigger=value=>{const [type,...rest]=value.split(':');return {trigger_type:type,trigger_value:rest.join(':')};};
const triggerKey=item=>`${item.trigger_type}:${item.trigger_type==='time'?(item.trigger_value||'21:00'):item.trigger_value}`;
const triggerText=item=>item.trigger_type==='time'?`At ${item.trigger_value}`:item.trigger_type==='now'?'When you choose Start':triggerLabels[item.trigger_value]||'Saved trigger';
const cleanAccount={status:'loading',csrf:'',routines:[],runs:[],available:[]};

function RoutineForm({action,draft,setDraft,busy,onSubmit,onCancel,submitLabel}){
 const selected=triggerKey(draft),options=triggerOptions[action.id]||[];
 function choose(value){const trigger=splitTrigger(value);setDraft({...draft,...trigger});}
 const selectValue=options.some(([value])=>value===selected)?selected:draft.trigger_type==='time'?options.find(([value])=>value.startsWith('time:'))?.[0]:selected;
 return <form className="routine-editor" onSubmit={onSubmit}>
  <label>Routine name<input required maxLength="80" value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
  <label>When to begin<select value={selectValue} onChange={event=>choose(event.target.value)}>{options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  {draft.trigger_type==='time'&&<label>Start time<input required type="time" value={draft.trigger_value} onChange={event=>setDraft({...draft,trigger_value:event.target.value})}/></label>}
  <label>Version<select value={draft.mode} onChange={event=>setDraft({...draft,mode:event.target.value})}><option value="full">Full routine</option><option value="simple">Simpler version</option></select></label>
  <div className="routine-actions"><button className="button" disabled={busy}>{busy?'Saving…':submitLabel}</button><button type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
 </form>;
}

export function DailyRoutines(){
 const {knowledgeNodes}=useKnowledge();
 const actions=Object.keys(routineChoices).map(id=>wellnessActions.find(action=>action.id===id)).filter(Boolean);
 const [selectedId,setSelectedId]=useState('evening-cue');
 const [simplified,setSimplified]=useState(false);
 const [run,setRun]=useState({active:false,paused:false,statuses:[],recordId:'',revision:0,snapshot:null});
 const [account,setAccount]=useState(cleanAccount);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [saveOpen,setSaveOpen]=useState(false);
 const [draft,setDraft]=useState(null);
 const [editing,setEditing]=useState(null);
 const [removing,setRemoving]=useState('');
 const restoredServerRun=useRef(false);
 const action=actions.find(item=>item.id===selectedId)||actions[0];
 const choice=routineChoices[action?.id]||routineChoices['evening-cue'];
 const previewSteps=useMemo(()=>action?(simplified?[action.easier]:action.steps):[],[action,simplified]);
 const steps=run.active&&run.snapshot?.steps||previewSteps;
 const completed=run.statuses.filter(status=>status==='done').length;
 const skipped=run.statuses.filter(status=>status==='skipped').length;
 const finished=run.active&&run.statuses.length>0&&run.statuses.every(status=>status!=='pending');
 const currentServerRun=run.recordId?account.runs.find(item=>item.id===run.recordId):null;
 const articles=wellnessCollections.routine.slugs.map(slug=>knowledgeNodes.find(node=>node.slug===slug)).filter(Boolean);

 useEffect(()=>{try{const saved=JSON.parse(sessionStorage.getItem('fitrooted-routine-prototype'));if(saved&&routineChoices[saved.selectedId]){setSelectedId(saved.selectedId);setSimplified(Boolean(saved.simplified));if(saved.run?.active)setRun(current=>({...current,...saved.run}));}}catch{}},[]);
 // Initial account discovery is intentionally run once; retries are explicit in the UI.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useEffect(()=>{loadAccount();},[]);
 useEffect(()=>{
  if(account.status!=='ready')return;
  if(!restoredServerRun.current&&!run.active){const saved=account.runs.find(item=>['in_progress','paused'].includes(item.status)&&item.snapshot?.steps?.length);if(saved){restoredServerRun.current=true;setSelectedId(saved.action_id);setSimplified(saved.snapshot.mode==='simple');setRun({active:true,paused:saved.status==='paused',statuses:saved.statuses,recordId:saved.id,revision:saved.revision,snapshot:saved.snapshot});}}
  try{const pending=JSON.parse(sessionStorage.getItem('fitrooted-routine-pending'));if(pending?.expires>Date.now()&&pending.expires<Date.now()+86400001&&routineChoices[pending.action_id]){setSelectedId(pending.action_id);setSimplified(pending.mode==='simple');setDraft(pending);setSaveOpen(true);}else if(pending)sessionStorage.removeItem('fitrooted-routine-pending');}catch{}
 },[account.status,account.runs,run.active]);

 async function loadAccount(){setAccount(value=>({...value,status:'loading'}));setError('');try{const response=await fetch('/api/auth/session',{cache:'no-store'}),session=await response.json();if(!response.ok)throw Error('Account check failed.');if(!session.authenticated){setAccount({...cleanAccount,status:'anonymous'});return;}if(!session.onboarded){setAccount({...cleanAccount,status:'setup'});return;}const loaded=await callApi({op:'list'},session.csrf,false);setAccount({status:'ready',csrf:session.csrf,routines:loaded.routines||[],runs:loaded.runs||[],available:loaded.available_action_ids||[]});}catch(e){setAccount({...cleanAccount,status:'error'});setError(e instanceof TypeError?'Connection interrupted. Try loading your records again.':e.message||'Saved routines are unavailable right now.');}}
 async function callApi(body,csrf=account.csrf,update=true){const response=await fetch('/api/routines',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(body)}),data=await response.json();if(!response.ok)throw Error(data.message||'This change did not complete.');if(update)setAccount(value=>({...value,status:'ready',routines:data.routines||[],runs:data.runs||[],available:data.available_action_ids||value.available}));return data;}
 async function write(body,success){setBusy(true);setError('');setMessage('');try{const data=await callApi(body);setMessage(success);return data;}catch(e){setError(e instanceof TypeError?'Connection interrupted. Your last confirmed record is unchanged.':e.message);return null;}finally{setBusy(false);}}
 function persistSession(nextRun,nextId=selectedId,nextSimplified=simplified){try{sessionStorage.setItem('fitrooted-routine-prototype',JSON.stringify({selectedId:nextId,simplified:nextSimplified,run:nextRun}));}catch{}}
 function selectMode(value){persistSession(run,selectedId,value);setSimplified(value);}
 function choose(id){const next={active:false,paused:false,statuses:[],recordId:'',revision:0,snapshot:null};persistSession(next,id,false);setSelectedId(id);setSimplified(false);setRun(next);setSaveOpen(false);document.getElementById('routine-workbench')?.scrollIntoView({behavior:'smooth',block:'start'});}
 function newDraft(){const trigger=splitTrigger(choice.defaultTrigger);return {request_id:freshId(),action_id:action.id,name:action.title,mode:simplified?'simple':'full',...trigger,expires:Date.now()+86400000};}
 function openSave(){setDraft(newDraft());setSaveOpen(true);setError('');setMessage('');}
 function keepPending(){const pending={...draft,expires:Date.now()+86400000};try{sessionStorage.setItem('fitrooted-routine-pending',JSON.stringify(pending));}catch{}}
 async function saveRoutine(event){event.preventDefault();if(account.status!=='ready')return;const data=await write({op:'save',request_id:draft.request_id,action_id:draft.action_id,name:draft.name,mode:draft.mode,trigger_type:draft.trigger_type,trigger_value:draft.trigger_value},'Routine saved to your account.');if(data){setSaveOpen(false);try{sessionStorage.removeItem('fitrooted-routine-pending');}catch{}}}
 async function updateRoutine(event){event.preventDefault();const data=await write({op:'update',id:editing.id,revision:editing.revision,name:editing.name,mode:editing.mode,trigger_type:editing.trigger_type,trigger_value:editing.trigger_value,status:editing.status},'Routine updated.');if(data)setEditing(null);}
 async function toggleRoutine(item){await write({op:'update',id:item.id,revision:item.revision,name:item.name,mode:item.mode,trigger_type:item.trigger_type,trigger_value:item.trigger_value,status:item.status==='paused'?'active':'paused'},item.status==='paused'?'Routine resumed.':'Routine paused.');}
 async function deleteRoutine(item){const data=await write({op:'delete',id:item.id,revision:item.revision},'Routine removed. Its execution history is still available.');if(data)setRemoving('');}
 async function start(saved=null){
  const snapshot={action_id:action.id,title:action.title,mode:simplified?'simple':'full',steps:previewSteps};
  if(account.status==='ready'){
   const id=freshId(),data=await write({op:'start_run',request_id:id,...(saved?{routine_id:saved.id}:{action_id:action.id,mode:simplified?'simple':'full'})},'Practice started and synced to your account.');if(!data)return;
   const record=data.runs.find(item=>item.id===id);if(record){setSelectedId(record.action_id);setSimplified(record.snapshot.mode==='simple');setRun({active:true,paused:false,statuses:record.statuses,recordId:record.id,revision:record.revision,snapshot:record.snapshot});}
  }else{const next={active:true,paused:false,statuses:emptyRun(previewSteps),recordId:'',revision:0,snapshot};persistSession(next);setRun(next);if(account.status==='error')setMessage('Account records are unavailable, so this practice stays in this browser session.');}
  document.getElementById('routine-workbench')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
 async function updateRun(statuses,status,feedback=''){
  if(!run.recordId){const next={...run,statuses,paused:status==='paused'};persistSession(next);setRun(next);return true;}
  const data=await write({op:'update_run',id:run.recordId,revision:run.revision,statuses,status,feedback},status==='completed'?'Practice saved to your history.':status==='paused'?'Practice paused and synced.':status==='stopped'?'Practice ended and saved to history.':'Practice progress saved.');
  if(!data)return false;const record=data.runs.find(item=>item.id===run.recordId);if(record)setRun(current=>({...current,statuses:record.statuses,paused:record.status==='paused',revision:record.revision,snapshot:record.snapshot}));return true;
 }
 async function mark(index,status){const statuses=run.statuses.map((value,i)=>i===index?(value===status?'pending':status):value),nextStatus=statuses.every(value=>value!=='pending')?'completed':'in_progress';await updateRun(statuses,nextStatus);}
 async function pauseRun(){await updateRun(run.statuses,run.paused?'in_progress':'paused');}
 async function endRun(){if(await updateRun(run.statuses,'stopped'))reset();}
 async function feedback(value){await updateRun(run.statuses,'completed',value);}
 function reset(){const next={active:false,paused:false,statuses:[],recordId:'',revision:0,snapshot:null};persistSession(next);setRun(next);setMessage('');}

 if(!action)return null;
 return <div className="wellness daily-routines">
  <section className="routine-header" aria-labelledby="daily-routines-title"><Link href={base}>← Chinese Wellness</Link><div><span className="eyebrow">DAILY ROUTINES</span><h1 id="daily-routines-title">Make one part of your day easier.</h1><p>Choose a short routine, preview the steps and try it now. Sign in when you want to keep routines and execution history across devices.</p></div><a href="#routine-reading">Browse related guides <ArrowRight aria-hidden="true"/></a></section>
  <section className="routine-picker" aria-labelledby="routine-picker-title"><div className="routine-section-heading"><span className="eyebrow">CHOOSE A STARTING POINT</span><h2 id="routine-picker-title">What would help today?</h2></div><div className="routine-choice-grid">{actions.map(item=>{const meta=routineChoices[item.id],Icon=meta.Icon;return <button key={item.id} className="routine-choice" aria-pressed={item.id===action.id} onClick={()=>choose(item.id)}><span className="routine-choice-icon"><Icon size={32} weight="duotone" aria-hidden="true"/></span><span><small>{meta.eyebrow}</small><strong>{item.title}</strong><span>{meta.summary}</span><b>{item.id===action.id?'Selected':'Open routine'} <ArrowRight aria-hidden="true"/></b></span></button>;})}</div></section>
  <section id="routine-workbench" className="routine-workbench" aria-labelledby="routine-workbench-title"><div className="routine-builder"><div className="routine-builder-heading"><div><span className="eyebrow">{run.active?'PRACTICE MODE':'ROUTINE PREVIEW'}</span><h2 id="routine-workbench-title">{run.snapshot?.title||action.title}</h2></div><span className="routine-time"><Clock size={20} aria-hidden="true"/> About 5 minutes to plan</span></div>
   {!run.active?<><div className="routine-mode" role="group" aria-label="Routine detail"><button aria-pressed={!simplified} onClick={()=>selectMode(false)}>Full routine</button><button aria-pressed={simplified} onClick={()=>selectMode(true)}>Simpler version</button></div><ol className="routine-preview-steps">{previewSteps.map((step,index)=><li key={step}><span>{index+1}</span><p>{step}</p></li>)}</ol><div className="routine-actions"><button className="button" disabled={busy} onClick={()=>start()}><Play weight="fill" aria-hidden="true"/>Try it now</button><button className="button secondary" disabled={busy} onClick={openSave}>Save my routine</button></div><p className="routine-note">Practice works without an account. Signed-in practice progress and completed runs are kept separately from exercise records.</p>
    {saveOpen&&draft&&<section className="routine-save-panel" aria-label="Save routine"><h3>Review before saving</h3><p>Choose a name and a clear starting cue. No notification is sent automatically.</p>{account.status==='ready'?<RoutineForm action={action} draft={draft} setDraft={setDraft} busy={busy} onSubmit={saveRoutine} onCancel={()=>setSaveOpen(false)} submitLabel="Confirm routine"/>:account.status==='loading'?<p role="status">Checking your account…</p>:account.status==='setup'?<><p>Complete account setup, then return here to save this routine.</p><Link className="button" href="/app" onClick={keepPending}>Complete account setup</Link></>:<><p>{account.status==='error'?'Account records are unavailable right now. You can retry or keep practising locally.':'Sign in to save this routine and return to this page.'}</p>{account.status==='error'?<button onClick={loadAccount}>Retry account records</button>:<Link className="button" href={'/login?next='+encodeURIComponent(routinePath)} onClick={keepPending}>Sign in & return</Link>}<button onClick={()=>setSaveOpen(false)}>Cancel</button></>}</section>}
   </>:<div className="routine-run"><div className="routine-run-progress"><div><strong>{finished?'Practice complete':run.paused?'Practice paused':'Move through one step at a time'}</strong><span>{completed} completed{skipped?` · ${skipped} skipped`:''}{run.recordId?' · synced':''}</span></div><progress value={completed+skipped} max={steps.length} aria-label="Routine steps reviewed"/></div><ol>{steps.map((step,index)=>{const status=run.statuses[index]||'pending';return <li key={step} data-status={status}><button disabled={busy||run.paused||finished} onClick={()=>mark(index,'done')} aria-label={`${status==='done'?'Undo completion of':'Complete'} step ${index+1}`}><span>{status==='done'?<Check aria-hidden="true"/>:index+1}</span><span>{step}</span></button><button className="routine-skip" disabled={busy||run.paused||finished} onClick={()=>mark(index,'skipped')}>{status==='skipped'?<><ArrowCounterClockwise aria-hidden="true"/>Undo skip</>:<><MinusCircle aria-hidden="true"/>Skip</>}</button></li>;})}</ol>
    {finished?<div className="routine-finished" role="status"><CheckCircle size={30} weight="fill" aria-hidden="true"/><div><strong>You reviewed this routine.</strong><p>{completed} completed and {skipped} skipped. This is a routine record, not an exercise record.</p>{run.recordId&&<div className="routine-feedback"><span>How did this format fit?</span>{[['helpful','Helpful'],['neutral','Fine'],['change','Needs a change']].map(([value,label])=><button key={value} disabled={busy} aria-pressed={currentServerRun?.feedback===value} onClick={()=>feedback(value)}>{label}</button>)}</div>}</div></div>:<div className="routine-run-controls"><button disabled={busy} onClick={pauseRun}>{run.paused?<><Play aria-hidden="true"/>Resume</>:<><Pause aria-hidden="true"/>Pause</>}</button></div>}
    <div className="routine-actions">{finished?<button className="button secondary" onClick={reset}><ArrowCounterClockwise aria-hidden="true"/>Close practice</button>:<button className="button secondary" disabled={busy} onClick={endRun}>End & keep record</button>}</div></div>}
   {message&&<p className="routine-status" role="status">{message}</p>}{error&&<p className="routine-error" role="alert"><WarningCircle aria-hidden="true"/>{error}</p>}
  </div><aside className="routine-summary" aria-label="Routine summary"><span className="routine-summary-icon"><choice.Icon size={34} weight="duotone" aria-hidden="true"/></span><span className="eyebrow">AT A GLANCE</span><h3>{choice.eyebrow}</h3><dl><div><dt>When</dt><dd>{choice.trigger}</dd></div><div><dt>Steps</dt><dd>{simplified?'1 simple step':`${action.steps.length} short steps`}</dd></div><div><dt>Account</dt><dd>{account.status==='ready'?'Ready to sync':'Not needed to try'}</dd></div></dl><p>This is a planning example. Change the timing, pause or stop if it does not fit your day.</p></aside></section>
  <section className="saved-routines" aria-labelledby="saved-routines-title"><div className="routine-section-heading"><span className="eyebrow">YOUR ROUTINES</span><h2 id="saved-routines-title">Keep what fits. Change what does not.</h2></div>
   {account.status==='loading'&&<div className="routine-account-state"><p role="status">Loading your saved routines…</p></div>}{account.status==='error'&&<div className="routine-account-state"><WarningCircle size={28}/><h3>Saved routines are unavailable.</h3><p>Your practice preview still works. Retry without losing this page.</p><button onClick={loadAccount}>Retry</button></div>}{account.status==='anonymous'&&<div className="routine-account-state"><h3>Save routines across devices</h3><p>Sign in to edit, pause and return to execution history. Trying a routine remains free without an account.</p><Link className="button secondary" href={'/login?next='+encodeURIComponent(routinePath)}>Sign in & return</Link></div>}{account.status==='setup'&&<div className="routine-account-state"><h3>Finish account setup</h3><p>Review the account terms before saving routines.</p><Link className="button secondary" href="/app">Complete account setup</Link></div>}
   {account.status==='ready'&&!account.routines.length&&<div className="routine-account-state"><h3>No saved routines yet</h3><p>Choose one of the two starting points above and select “Save my routine.”</p></div>}
   {account.status==='ready'&&account.routines.length>0&&<div className="saved-routine-grid">{account.routines.map(item=>{const template=actions.find(value=>value.id===item.action_id),available=account.available.includes(item.action_id)&&item.snapshot;return <article key={item.id} className="saved-routine-card" data-paused={item.status==='paused'}><span className="eyebrow">{item.status==='paused'?'PAUSED':'ACTIVE'} · {item.mode==='simple'?'SIMPLE':'FULL'}</span><h3>{item.name}</h3><p>{triggerText(item)} · {item.mode==='simple'?'1 step':`${item.snapshot?.steps?.length||3} steps`}</p>{!available&&<p className="routine-error"><WarningCircle/>The supporting content is unavailable. You can pause or remove this plan; its history remains.</p>}{editing?.id===item.id&&template?<RoutineForm action={template} draft={editing} setDraft={setEditing} busy={busy} onSubmit={updateRoutine} onCancel={()=>setEditing(null)} submitLabel="Save changes"/>:<div className="saved-routine-actions"><button className="button" disabled={busy||item.status==='paused'||!available} onClick={()=>{setSelectedId(item.action_id);setSimplified(item.mode==='simple');start(item);}}><Play/>Start</button><button disabled={busy} onClick={()=>setEditing({...item})}><PencilSimple/>Edit</button><button disabled={busy||(!available&&item.status==='paused')} onClick={()=>toggleRoutine(item)}>{item.status==='paused'?<><Play/>Resume</>:<><Pause/>Pause</>}</button><button disabled={busy} onClick={()=>setRemoving(item.id)}><Trash/>Remove</button></div>}{removing===item.id&&<div className="routine-remove"><p>Remove this saved plan? Its past execution records will remain.</p><button disabled={busy} onClick={()=>deleteRoutine(item)}>Confirm removal</button><button disabled={busy} onClick={()=>setRemoving('')}>Keep routine</button></div>}</article>;})}</div>}
   {account.status==='ready'&&account.runs.length>0&&<div className="routine-history"><h3>Recent execution history</h3><p>Routine records remain separate from exercise totals.</p><ul>{account.runs.slice(0,8).map(item=><li key={item.id}><span><strong>{item.snapshot?.title||'Saved routine'}</strong><small>{new Date(item.started_at).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})}</small></span><span>{item.status.replace('_',' ')} · {item.statuses.filter(value=>value==='done').length}/{item.statuses.length} completed{item.feedback?` · ${item.feedback}`:''}</span></li>)}</ul></div>}
  </section>
  <section id="routine-reading" className="routine-reading" aria-labelledby="routine-reading-title"><div className="routine-section-heading"><span className="eyebrow">RELATED READING</span><h2 id="routine-reading-title">Understand the idea behind the routine.</h2><p>Read the practical explanation, limits and sources. No account needed.</p></div><div className="routine-reading-grid">{articles.map(article=><Link href={'/answers/'+article.slug} key={article.slug}><BookOpen size={26} aria-hidden="true"/><span><strong>{article.title}</strong><small>{wellnessPreviews[article.slug]||article.description||article.quick}</small></span><ArrowRight aria-hidden="true"/></Link>)}</div></section>
 </div>;
}
