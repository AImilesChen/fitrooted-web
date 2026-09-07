import {handleMember} from '../../../lib/member-api.mjs';
import {runtimeEnv} from '../../../lib/runtime-env.mjs';
import {searchAnswers} from '../../../lib/routes.mjs';
export const dynamic='force-dynamic';
async function handler(request:Request){
 const url=new URL(request.url);
 if(url.pathname==='/api/search'&&request.method==='GET'){
  const q=url.searchParams.get('q')||'';
  return Response.json(q.length>120?{code:'INVALID_QUERY',message:'Use at most 120 characters.'}:{answers:searchAnswers(q)},{status:q.length>120?400:200,headers:{'Cache-Control':'no-store'}});
 }
 if(/^\/api\/(payments|checkout|subscription|orders|downloads)(\/|$)/.test(url.pathname))return Response.json({code:'PAYMENTS_CLOSED',message:'Purchases are not open. No payment was taken.'},{status:503,headers:{'Cache-Control':'no-store'}});
 return handleMember(request,await runtimeEnv());
}
export const GET=handler;
export const POST=handler;
export const PATCH=handler;
