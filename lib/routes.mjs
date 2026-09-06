import {routes} from './design-data.js';
export const routeMap=new Map(routes.filter(([p])=>p!='/404'));
export const isPrivate=p=>/^\/(app|account|admin)(\/|$)/.test(p);
export function safeNext(value){return typeof value==='string'&&routeMap.has(value)&&isPrivate(value)?value:'/app';}
export const publishedAnswers=[];
export function searchAnswers(q){return publishedAnswers.filter(a=>a.title.toLowerCase().includes(q.toLowerCase()));}
export const canonical=p=>'https://fitrooted.com'+(p==='/'?'':p);
