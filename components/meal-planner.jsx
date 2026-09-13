'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ShoppingCart} from '@phosphor-icons/react';
import {recipes,catalogRecipes,ingredients} from '../lib/wellness-meals.mjs';
import {createWeek,mealCandidates,mondayForDate,validateMealPlan,emptyExtras} from '../lib/meal-library.mjs';
import {MealNav,MealVisual,RecipeBody,MealCard} from './meal-center';

const base='/knowledge/chinese-wellness';
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const slots=['Breakfast','Lunch','Dinner'];
const draftKey='fitrooted-meal-draft';
const sessionKey='fitrooted-meal-working-copy-v2';
const defaultPrefs={maxTime:60,avoid:[],style:'any',variety:'variety',cuisine:'chinese'};
const getRecipe=(id,snapshot)=>snapshot?.find(r=>r.id===id)||recipes.find(r=>r.id===id);

export function MealPlanner(){
 const [menu,setMenu]=useState(()=>createWeek(recipes,defaultPrefs).menu);
 const [extras,setExtras]=useState(emptyExtras);
 const [servings,setServings]=useState(1),[day,setDay]=useState(0),[slot,setSlot]=useState(0);
 const [page,setPage]=useState(0),[all,setAll]=useState(false),[query,setQuery]=useState('');
 const [prefs,setPrefs]=useState(defaultPrefs),[week,setWeek]=useState('');
 const [saved,setSaved]=useState([]),[revision,setRevision]=useState(0),[snapshot,setSnapshot]=useState(null);
 const [checked,setChecked]=useState([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const [ready,setReady]=useState(false),[signedIn,setSignedIn]=useState(null),[dirty,setDirty]=useState(false);
 const [generation,setGeneration]=useState(1),[deleteWeek,setDeleteWeek]=useState('');

 useEffect(()=>{
  let restored=false;
  try{
   const raw=sessionStorage.getItem(sessionKey)||sessionStorage.getItem(draftKey);
   const draft=raw&&JSON.parse(raw);
   if(draft&&draft.expires>Date.now()&&draft.expires<Date.now()+3600001){
    const date=draft.week||mondayForDate();
    validateMealPlan({...draft,week:date},recipes);
    setMenu(draft.menu);setExtras(draft.extras||emptyExtras());setServings(draft.servings);setWeek(date);
    setRevision(Number.isInteger(draft.revision)?draft.revision:0);
    setDirty(draft.dirty!==false);setMessage('Your working menu is restored in this tab.');restored=true;
   }
  }catch{}
  if(!restored)setWeek(mondayForDate());
  const id=new URLSearchParams(window.location.search).get('recipe');
  const recipe=recipes.find(r=>r.id===id);
  if(recipe&&['side','dessert'].includes(recipe.kind)){setExtras(previous=>previous.map((row,d)=>d===0?row.map((ids,s)=>s===1?[...new Set([...ids,recipe.id])].slice(-2):ids):row));setSlot(1);setDirty(true);setMessage('Extra added to Monday lunch. Review the menu and save when ready.');window.history.replaceState(null,'',base+'/meals');}
  else if(recipe){const target=recipe.kind==='breakfast'?0:1;setSlot(target);setMenu(previous=>previous.map((row,i)=>i===0?row.map((v,j)=>j===target?id:v):row));setDirty(true);setMessage('Recipe added to Monday. Choose a different day below if needed.');window.history.replaceState(null,'',base+'/meals');}
  setReady(true);
  let active=true;
  (async()=>{try{
   const auth=await fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.json());
   if(!active)return;setSignedIn(Boolean(auth.authenticated));
   if(auth.authenticated){const response=await fetch('/api/meal-plans',{method:'POST',headers:{'Content-Type':'application/json','x-csrf-token':auth.csrf},body:JSON.stringify({op:'list'})});const data=await response.json();if(active&&response.ok){setSaved(data.plans);try{const draft=JSON.parse(sessionStorage.getItem(sessionKey)||'null');const match=data.plans.find(p=>p.week===draft?.week&&p.revision===draft?.revision);if(match)setSnapshot(match.snapshot);}catch{}}}
  }catch{if(active)setMessage('Account connection unavailable. You can keep choosing meals and retry saving.');}})();
  return ()=>{active=false;};
 },[]);

 useEffect(()=>{
  if(!ready)return;
  try{sessionStorage.setItem(sessionKey,JSON.stringify({menu,extras,servings,week,revision,dirty,expires:Date.now()+3600000}));}catch{}
 },[menu,extras,servings,week,revision,dirty,ready]);

 useEffect(()=>{
  let wasOpen=false;
  const before=()=>{const overview=document.querySelector('.meal-overview');if(overview){wasOpen=overview.open;overview.open=true;}};
  const after=()=>{const overview=document.querySelector('.meal-overview');if(overview)overview.open=wasOpen;};
  window.addEventListener('beforeprint',before);window.addEventListener('afterprint',after);
  return ()=>{window.removeEventListener('beforeprint',before);window.removeEventListener('afterprint',after);};
 },[]);

 const current=getRecipe(menu[day][slot],snapshot);
 const choices=mealCandidates(catalogRecipes,menu,day,slot,prefs,query);
 const start=Math.min(page*5,Math.max(0,Math.ceil(choices.length/5)-1)*5);
 const visible=all?choices:choices.slice(start,start+5);
 // Saved snapshots determine shopping amounts, including older recipe versions.
 const totals={};
 for(const id of [...menu.flat(),...extras.flat(2)])for(const [key,grams] of getRecipe(id,snapshot).items)totals[key]=(totals[key]||0)+grams*servings;
 const conflicts=[...menu.flat(),...extras.flat(2)].filter(id=>getRecipe(id,snapshot).items.some(([k])=>prefs.avoid.includes(k)||(prefs.style==='plant'&&['egg','milk','noodles','chicken','beef','pork','fish','prawns'].includes(k))));
 const touch=()=>{setDirty(true);setChecked([]);};
 const selectSlot=(d,s)=>{setDay(d);setSlot(s);setPage(0);setAll(false);setQuery('');};
 const change=id=>{setMenu(previous=>previous.map((row,i)=>i===day?row.map((v,j)=>j===slot?id:v):row));touch();setMessage(`${getRecipe(id,snapshot).title} selected for ${days[day]} ${slots[slot].toLowerCase()}. Save your changes when ready.`);};
 const changePrefs=next=>{setPrefs(next);setPage(0);};
 const changeWeek=e=>{const next=mondayForDate(e.currentTarget.value);setWeek(next);setRevision(0);touch();if(next!==e.currentTarget.value)setMessage('The week starts on Monday '+next+'.');};

 async function account(op,extra={}){
  setBusy(true);
  try{
   if(op==='save')validateMealPlan({menu,extras,servings,week},recipes);
   const auth=await fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.json());
   setSignedIn(Boolean(auth.authenticated));
   if(!auth.authenticated)throw Error('Sign in to save this menu to your account. Your working menu stays in this tab.');
   const response=await fetch('/api/meal-plans',{method:'POST',headers:{'Content-Type':'application/json','x-csrf-token':auth.csrf},body:JSON.stringify({op,...extra})});
   const data=await response.json();if(!response.ok)throw Error(data.message||'Could not save changes. Please retry.');
   if(data.plans){setSaved(data.plans);if(op==='save'){const p=data.plans.find(p=>p.week===week);setRevision(p.revision);setSnapshot(p.snapshot);setDirty(false);}}
   if(op==='delete'){setSaved(previous=>previous.filter(p=>p.week!==extra.week));setDeleteWeek('');if(extra.week===week){setRevision(0);setDirty(true);}}
   setMessage(op==='save'?'Menu saved. You can reopen this week from My saved weeks.':op==='delete'?'Saved week deleted. Your working menu is still here.':'Saved menus refreshed.');
  }catch(e){setMessage(e.message);}finally{setBusy(false);}
 }

 function recommend(){
  try{const result=createWeek(catalogRecipes,prefs,saved.filter(p=>p.week!==week).flatMap(p=>p.menu.flat()),generation);setMenu(result.menu);setExtras(emptyExtras());setGeneration(generation+1);touch();setPage(0);setMessage(result.warnings.join(' ')||'21 different dishes selected for your week. Review each meal and save when ready.');}
  catch(e){setMessage(e.message);}
 }

 return <div className="wellness meal-center">
  <MealNav/><span className="eyebrow">CHOOSE · COOK · KEEP YOUR WEEK</span>
  <h1>Your week, your meals.</h1>
  <p>Choose a day, pick breakfast, lunch or dinner, then select a dish. Each card is one meal option, not a requirement to cook five dishes.</p>
  <div className="meal-intro-stats"><span><strong>{catalogRecipes.length}</strong> illustrated recipes</span><span><strong>7 days × 3 meals</strong> editable menu</span><span><strong>1 shopping list</strong> from your choices</span></div>
  <p className="fine">Chinese home cooking comes first. Main portions include their listed accompaniments; add up to two optional sides or desserts per meal. Suggestions vary dishes and cooking styles; the collection does not promise a repeat-free month.</p>

  <div className="meal-filters">
   <label>Servings<select value={servings} onChange={e=>{setServings(+e.target.value);touch();}}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
   <label>Cooking time<select value={prefs.maxTime} onChange={e=>changePrefs({...prefs,maxTime:+e.target.value})}>{[20,30,45,60].map(n=><option key={n} value={n}>Up to {n} min</option>)}</select></label>
   <label>Collection<select value={prefs.cuisine} onChange={e=>changePrefs({...prefs,cuisine:e.target.value})}><option value="chinese">Chinese & Chinese-inspired</option><option value="all">All recipes</option></select></label><label>Preference<select value={prefs.style} onChange={e=>changePrefs({...prefs,style:e.target.value})}><option value="any">All recipes</option><option value="plant">Plant ingredients only</option></select></label>
   <label>Variety<select value={prefs.variety} onChange={e=>changePrefs({...prefs,variety:e.target.value})}><option value="variety">Prefer fewer repeats</option><option value="simple">Keep preparation simple</option></select></label>
   <button className="button" onClick={recommend}>Suggest a different week</button>
  </div>
  <details><summary>Ingredients to leave out</summary><div className="meal-exclusions">{Object.keys(ingredients).map(k=><label key={k}><input type="checkbox" checked={prefs.avoid.includes(k)} onChange={e=>changePrefs({...prefs,avoid:e.target.checked?[...prefs.avoid,k]:prefs.avoid.filter(x=>x!==k)})}/>{k}</label>)}</div><p>Filters affect suggestions. Existing choices stay until you replace them. Check packaging for allergens.</p></details>
  {conflicts.length>0&&<p className="meal-note" role="alert">{conflicts.length} selected meals contain ingredients you have now excluded. Choose replacements or use “Suggest a different week”.</p>}

  <section className="meal-save" aria-label="Save your weekly menu">
   <label>Week of<input type="date" value={week} onInput={changeWeek} onChange={changeWeek}/></label>
   <span>{dirty?'Unsaved changes':revision?'Saved to your account':'Ready to customise'}</span>
   <button className="button" disabled={busy||!week} onClick={()=>account('save',{menu,extras,servings,week,revision})}>{busy?'Please wait…':'Save this week'}</button>
   <button disabled={busy} onClick={()=>account('list')}>Refresh saved menus</button>
   {signedIn!==true&&<Link href={'/login?next='+base+'/meals'}>Sign in & keep draft</Link>}
   <button onClick={()=>window.print()}>Print menu & shopping list</button>
  </section>
  <p className="meal-status" role="status" aria-live="polite">{message}</p>
  <details className="meal-saved"><summary>My saved weeks ({saved.length})</summary>
   {!saved.length&&<p>{signedIn?'No saved weeks yet. Save your first menu above.':'Sign in to see the menus saved to your account.'}</p>}
   {saved.map(p=><div className="meal-saved-row" key={p.id}><button onClick={()=>{setWeek(p.week);setMenu(p.menu);setExtras(p.extras||emptyExtras());setServings(p.servings);setRevision(p.revision);setSnapshot(p.snapshot);setChecked([]);setDirty(false);setMessage('Saved week '+p.week+' loaded, including its recipe versions.');}}>{p.week} · {p.servings} serving(s) · Open menu</button>{deleteWeek===p.week?<><button disabled={busy} onClick={()=>account('delete',{week:p.week,revision:p.revision})}>Confirm delete</button><button onClick={()=>setDeleteWeek('')}>Keep week</button></>:<button onClick={()=>setDeleteWeek(p.week)}>Delete</button>}</div>)}
  </details>

  <details className="meal-overview"><summary>Review or edit all 21 meals</summary><section className="meal-week-summary" aria-label="Your seven-day menu"><h2>Your seven-day menu</h2>
   {menu.map((row,d)=><div key={d}><h3>{days[d]}</h3>{row.map((id,s)=><button className="meal-summary-choice" key={s} aria-pressed={day===d&&slot===s} onClick={()=>selectSlot(d,s)}><strong>{slots[s]}</strong><span>{getRecipe(id,snapshot).title}</span><small>{extras[d][s].map(id=>getRecipe(id,snapshot).title).join(" + ")}</small><span aria-hidden="true">→</span></button>)}</div>)}
  </section></details>
  <nav className="meal-day-tabs" aria-label="Choose a day">{days.map((name,i)=><button key={name} aria-pressed={day===i} onClick={()=>selectSlot(i,slot)}>{name.slice(0,3)}</button>)}</nav>
  <nav className="meal-slot-tabs" aria-label="Choose a meal">{slots.map((name,i)=><button key={name} aria-pressed={slot===i} onClick={()=>selectSlot(day,i)}>{name}</button>)}</nav>
  <h2>{days[day]} · {slots[slot]}</h2>
  <div className="meal-selected"><MealVisual recipe={current}/><div><span className="eyebrow">YOUR SELECTED DISH</span><h3>{current.title}</h3><p>{current.time} minutes · {servings} serving(s)</p><a href="#selected-recipe">Ingredients & cooking steps ↓</a> · <Link href={base+'/recipes/'+current.id}>Open recipe page →</Link></div></div>
  <section className="meal-extras"><h2>Optional sides & desserts</h2><p>For {days[day]} {slots[slot].toLowerCase()} · accompaniments, not replacements for the main meal. Portions follow the {servings} serving(s) selected above.</p>
   <ul>{extras[day][slot].map(id=><li key={id}><Link href={base+'/recipes/'+id}>{getRecipe(id,snapshot).title}</Link><button onClick={()=>{setExtras(prev=>prev.map((row,d)=>d===day?row.map((ids,s)=>s===slot?ids.filter(v=>v!==id):ids):row));touch();}}>Remove</button></li>)}</ul>
   <label>Add an extra<select value="" disabled={extras[day][slot].length>=2} onChange={e=>{const id=e.target.value;if(id){setExtras(prev=>prev.map((row,d)=>d===day?row.map((ids,s)=>s===slot?[...ids,id]:ids):row));touch();}}}><option value="">Choose a side or dessert</option>{catalogRecipes.filter(r=>['side','dessert'].includes(r.kind)&&!extras[day][slot].includes(r.id)&&!r.items.some(([k])=>prefs.avoid.includes(k)||(prefs.style==='plant'&&['egg','milk','noodles','chicken','beef','pork','fish','prawns'].includes(k)))).map(r=><option key={r.id} value={r.id}>{r.title} · {r.time} min</option>)}</select></label>
   {extras[day][slot].length>=2&&<p>Two extras selected. Remove one to choose another.</p>}
  </section>
  <h3>Choose another meal</h3>
  <label className="meal-search">Find a dish or ingredient<input type="search" value={query} placeholder="Try pancakes, tofu or soup" onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label>
  <p>{choices.length} matching dishes · {choices.length?`showing ${all?1:start+1}–${all?choices.length:Math.min(start+5,choices.length)}`:'no results'}. Meals not yet in your week appear first.</p>
  <div className="meal-cards meal-candidates">{visible.map(r=><MealCard key={r.id} r={r} choose={change} selected={r.id===current.id} used={menu.flat().includes(r.id)}/>)}</div>
  {!choices.length&&<p>No dishes match. Clear your search or allow more time and ingredients.</p>}
  {choices.length>5&&<div className="meal-pagination">{!all&&<><button disabled={start===0} onClick={()=>setPage(Math.max(0,page-1))}>Previous 5</button><button disabled={start+5>=choices.length} onClick={()=>setPage(page+1)}>Next 5</button></>}<button onClick={()=>{setAll(!all);setPage(0);}}>{all?'Show 5 at a time':`Show all ${choices.length} dishes`}</button></div>}

  <section id="selected-recipe"><h2>Cook: {current.title}</h2><RecipeBody r={current} servings={servings}/></section>
  <section id="shopping-list"><ShoppingCart size={40} aria-hidden="true"/><h2>Shopping list</h2><p>Totals for your 21 selected meals and optional extras × {servings} serving(s). Edible weights; purchase weights may be higher. Cook across the week, not seven days of refrigerated cooked food.</p>
   {Object.entries(totals).sort(([a],[b])=>a.localeCompare(b)).map(([k,g])=><label className="meal-shopping" key={k}><input type="checkbox" checked={checked.includes(k)} onChange={e=>setChecked(e.target.checked?[...checked,k]:checked.filter(x=>x!==k))}/><span>{ingredients[k].name}</span><strong>{Math.round(g)} g</strong></label>)}
  </section>
  <button className="button" onClick={()=>window.dispatchEvent(new CustomEvent('fitrooted:ask',{detail:{slug:'wellness-meal-prep',question:('Help me organise cooking and shopping for '+servings+' serving(s) per meal. '+menu.map((row,d)=>days[d]+': '+row.map((id,s)=>slots[s]+' '+getRecipe(id,snapshot).title+(extras[d][s].length?' + '+extras[d][s].map(x=>getRecipe(x,snapshot).title).join(', '):'')).join('; ')).join('. ')).slice(0,1200)}}))}>Ask AI about this week</button>
  <p className="fine">Your working menu stays in this tab for up to one hour. Save to your account to keep it across devices. Shopping ticks and ingredient exclusions are not saved to your account.</p>
 </div>;
}
