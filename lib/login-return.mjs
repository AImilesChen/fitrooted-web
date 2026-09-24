import {courseRoutes,movementBase} from './movement-courses.mjs';
const destinations=new Set([movementBase,...courseRoutes.map(([p])=>p),'/knowledge/chinese-wellness/meals','/knowledge/chinese-wellness/routines','/app','/app/progress','/app/library','/app/account','/app/knowledge','/ai','/account/downloads','/account/billing','/guides/fat-loss-strength-starter','/guides/fat-loss-starter-kit','/guides/beginner-strength-kit','/guides/consistency-restart-kit','/guides/planning-progress-kit','/app/plan','/app/logs','/app/chat','/app/profile','/app/reviews','/app/reviews/example','/account/settings']);
const memberTabs={
 '/app/progress':new Set(['plan','activity','reviews']),
 '/app/library':new Set(['saved','kits']),
 '/app/account':new Set(['membership','context','privacy']),
};
export function loginReturnPath(value){
 if(destinations.has(value))return value;
 if(typeof value!=='string'||!value.startsWith('/'))return null;
 try{
  const url=new URL(value,'https://fitrooted.invalid');
  if(url.origin!=='https://fitrooted.invalid'||url.hash)return null;
  const pricingPlan=url.searchParams.get('plan');
  if(url.pathname==='/pricing'&&['standard','plus'].includes(pricingPlan)&&[...url.searchParams.keys()].every(key=>key==='plan'))return `/pricing?plan=${pricingPlan}`;
  const allowedTabs=memberTabs[url.pathname],tab=url.searchParams.get('tab');
  if(allowedTabs&&tab&&allowedTabs.has(tab)&&[...url.searchParams.keys()].every(key=>key==='tab'))return `${url.pathname}?tab=${tab}`;
  const match=url.pathname.match(/^\/answers\/([a-z0-9-]{1,80})$/),save=url.searchParams.get('save');
  if(match&&![...url.searchParams.keys()].length)return url.pathname;
  const startArticle=url.searchParams.get('article');
  if(url.pathname==='/start'&&url.searchParams.get('ask')==='1'&&/^[a-z0-9-]{1,80}$/.test(startArticle||'')&&[...url.searchParams.keys()].every(key=>['ask','article'].includes(key)))return `/start?ask=1&article=${startArticle}`;
  if(url.pathname==='/knowledge'&&/^[a-z0-9-]{1,80}$/.test(save||'')&&[...url.searchParams.keys()].every(key=>key==='save'))return `/knowledge?save=${save}`;
  if(match&&save===match[1]&&[...url.searchParams.keys()].every(key=>key==='save'))return `${url.pathname}?save=${save}`;
  if(!match||url.searchParams.get('ask')!=='1'||url.searchParams.get('article')!==match[1]||[...url.searchParams.keys()].some(key=>!['ask','article'].includes(key)))return null;
  return `${url.pathname}?ask=1&article=${match[1]}`;
 }catch{return null;}
}
