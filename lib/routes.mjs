import {routes} from './route-data.mjs';
import {movementLearningRoutes} from './movement-courses.mjs';
import {knowledgeNodes,sources} from './editorial-content.mjs';
import {publicSearch} from './content-gate.mjs';
export const routeMap=new Map([...routes,...movementLearningRoutes].filter(([p])=>p!='/404'));
export const isPrivate=p=>/^\/(app|account|admin)(\/|$)/.test(p);
export function safeNext(value){return typeof value==='string'&&routeMap.has(value)&&(isPrivate(value)||['/knowledge/chinese-wellness/meals','/knowledge/chinese-wellness/routines'].includes(value)||value.startsWith('/knowledge/chinese-wellness/movement'))?value:'/app';}
export function searchAnswers(q){return publicSearch(knowledgeNodes,sources,q);}
export const canonical=p=>'https://fitrooted.com'+(p==='/'?'':p);
