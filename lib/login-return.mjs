const destinations=new Set(['/knowledge/chinese-wellness/meals','/app','/ai','/account/downloads','/account/billing','/guides/fat-loss-strength-starter','/app/plan','/app/logs','/app/chat','/app/profile','/app/reviews','/app/reviews/example','/account/settings']);
export const loginReturnPath=value=>destinations.has(value)?value:null;
