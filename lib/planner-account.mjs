// Bound initial account loading: editing unlocks only after this settles. Aborted
// responses cannot subsequently replace the working draft.
export async function loadPlannerAccount({fetcher=fetch,signal,timeoutMs=15000}={}) {
 const controller=new AbortController();
 const abort=()=>controller.abort(signal?.reason);
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 let timer;
 const cancelled=new Promise((_,reject)=>{
  const fail=()=>reject(controller.signal.reason||new Error('Account loading cancelled.'));
  if(controller.signal.aborted)fail();else controller.signal.addEventListener('abort',fail,{once:true});
  timer=setTimeout(()=>controller.abort(new Error('Account loading timed out.')),timeoutMs);
 });
 const request=async()=>{
  const authResponse=await fetcher('/api/auth/session',{cache:'no-store',signal:controller.signal});
  if(!authResponse.ok)throw Error('Cannot check your account.');
  const auth=await authResponse.json();
  if(!auth.authenticated)return {authenticated:false,plans:[]};
  const response=await fetcher('/api/meal-plans',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json','x-csrf-token':auth.csrf},body:JSON.stringify({op:'list'})});
  const data=await response.json();
  if(!response.ok||!Array.isArray(data.plans))throw Error('Cannot load saved menus.');
  return {authenticated:true,plans:data.plans};
 };
 try{return await Promise.race([request(),cancelled]);}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
