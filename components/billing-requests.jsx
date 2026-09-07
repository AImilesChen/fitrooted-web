'use client';
import {useEffect,useState} from 'react';
export function BillingRequests({csrf}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 async function load(){const r=await fetch('/api/billing/requests',{cache:'no-store'}),d=await r.json();if(!r.ok)throw new Error(d.message||'Could not load billing requests.');setData(d);}
 useEffect(()=>{load().catch(e=>setError(e.message));},[]);
 async function send(id,kind){setBusy(true);setError('');try{const r=await fetch('/api/billing/requests',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf||''},body:JSON.stringify({subscription_id:id,kind})}),d=await r.json();if(!r.ok)throw new Error(d.message);setNotice(d.message+' Reference: '+d.request.id);await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section><h2>Refund and contract withdrawal requests</h2><p>These are separate from cancelling renewal. A request is not a completed refund. For an earlier period, email hello@fitrooted.com with the billing reference.</p>{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}{!data?<p>Loading requests...</p>:<>{!data.subscriptions.length&&<p>No subscriptions are recorded.</p>}{data.subscriptions.map(s=><article key={s.id} className="panel"><h3>{s.id}</h3><p>{s.status} · Renewal {s.cancel_at_period_end?'set to stop':'not marked as cancelled'}</p><button disabled={busy} onClick={()=>send(s.id,'refund')}>Request current-period refund</button><button disabled={busy} onClick={()=>send(s.id,'withdrawal')}>Request contract withdrawal</button></article>)}{data.requests.map(r=><p key={r.id}>{r.kind} · {r.status} · Reference {r.id}</p>)}</>}</section>;
}
