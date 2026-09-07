import {serviceStates} from '../lib/service-errors.mjs';
export default function ServiceNotice({state='unavailable',requestId}) {
  const item=serviceStates[state]||serviceStates.unavailable;
  return <div role={item.tone} className={'notice service-notice '+(item.tone==='alert'?'error':'')} aria-live={item.tone==='alert'?'assertive':'polite'}><div><strong>{item.title}</strong><p>{item.message}</p>{requestId&&<small>Request reference: {requestId}</small>}</div></div>;
}
