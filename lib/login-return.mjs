import {courseRoutes,movementBase} from './movement-courses.mjs';
const destinations=new Set([movementBase,...courseRoutes.map(([p])=>p),'/knowledge/chinese-wellness/meals','/knowledge/chinese-wellness/routines','/app','/ai','/account/downloads','/account/billing','/guides/fat-loss-strength-starter','/app/plan','/app/logs','/app/chat','/app/profile','/app/reviews','/app/reviews/example','/account/settings']);
export const loginReturnPath=value=>destinations.has(value)?value:null;
