export const memberDestinations=Object.freeze([
 ['/app','Overview'],
 ['/app/progress','My Progress'],
 ['/app/library','My Library'],
 ['/app/feedback','Feedback'],
 ['/app/account','Account'],
]);

const legacyRoutes=new Map([
 ['/app/plan','/app/progress?tab=plan'],
 ['/app/logs','/app/progress?tab=activity'],
 ['/app/reviews','/app/progress?tab=reviews'],
 ['/app/knowledge','/app/library?tab=saved'],
 ['/app/profile','/app/account?tab=context'],
 ['/account/downloads','/app/library?tab=kits'],
 ['/account/billing','/app/account?tab=membership'],
 ['/account/settings','/app/account?tab=privacy'],
]);

const productPattern=/^[a-z0-9-]{1,80}$/;
export function canonicalMemberRoute(path,params={}){
 const destination=legacyRoutes.get(path);if(!destination)return null;
 const target=new URL(destination,'https://fitrooted.invalid');
 if(path==='/account/downloads'){
  const checkout=typeof params.checkout==='string'?params.checkout:'';
  const product=typeof params.product==='string'?params.product:'';
  if(['returned','cancelled'].includes(checkout))target.searchParams.set('checkout',checkout);
  if(productPattern.test(product))target.searchParams.set('product',product);
 }
 return target.pathname+target.search;
}
