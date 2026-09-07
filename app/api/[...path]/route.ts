import {handlePayments} from '../../../lib/payments.mjs';
import {handleMember} from '../../../lib/member-api.mjs';
import {runtimeEnv} from '../../../lib/runtime-env.mjs';
import {searchAnswers} from '../../../lib/routes.mjs';
export const dynamic='force-dynamic';
async function handler(request:Request){
 const url=new URL(request.url);
 if(url.pathname==='/api/search'&&request.method==='GET'){
  const q=url.searchParams.get('q')||'';
  return Response.json(q.length>120?{code:'INVALID_QUERY',message:'Use at most 120 characters.'}:{answers:searchAnswers(q),status:'ready'},{status:q.length>120?400:200,headers:{'Cache-Control':'no-store'}});
 }
 if(['/api/checkout','/api/subscription/portal','/api/payments/webhook'].includes(url.pathname))return handlePayments(request,await runtimeEnv());
 if(/^\/api\/(orders|downloads)(\/|$)/.test(url.pathname))return Response.json({code:'PAYMENTS_CLOSED'},{status:503});
 return handleMember(request,await runtimeEnv());
}
export const GET=handler;
export const POST=handler;
export const PATCH=handler;
