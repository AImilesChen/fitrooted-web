import {courseRoutes,movementBase} from './movement-courses.mjs';
const destinations=new Set([movementBase,...courseRoutes.map(([p])=>p),'/knowledge/chinese-wellness/meals','/knowledge/chinese-wellness/routines','/app','/ai','/account/downloads','/account/billing','/guides/fat-loss-strength-starter','/app/plan','/app/logs','/app/chat','/app/profile','/app/reviews','/app/reviews/example','/account/settings']);
export function loginReturnPath(value){
 if(destinations.has(value))return value;
 if(typeof value!=='string'||!value.startsWith('/'))return null;
 try{
  const url=new URL(value,'https://fitrooted.invalid');
  if(url.origin!=='https://fitrooted.invalid'||url.hash)return null;
  const match=url.pathname.match(/^\/answers\/([a-z0-9-]{1,80})$/);
  if(!match||url.searchParams.get('ask')!=='1'||url.searchParams.get('article')!==match[1]||[...url.searchParams.keys()].some(key=>!['ask','article'].includes(key)))return null;
  return `${url.pathname}?ask=1&article=${match[1]}`;
 }catch{return null;}
}
