import {handleBillingRequests} from '../../../lib/billing-requests.mjs';
import {handleOrderAdmin} from '../../../lib/admin-orders-api.mjs';
import {checkedChatStream} from '../../../lib/chat-stream.mjs';
import {integrationCheck} from '../../../lib/integration-check.mjs';
import {handlePdfCommerce} from '../../../lib/pdf-commerce.mjs';
import {handlePayments} from '../../../lib/payments.mjs';
import {handleMember} from '../../../lib/member-api.mjs';
import {runtimeEnv} from '../../../lib/runtime-env.mjs';
import {publicSearch} from '../../../lib/content-gate.mjs';
import {loadEditorialContent} from '../../../lib/editorial-store.mjs';
import {handleEditorial} from '../../../lib/editorial-api.mjs';
import {handleKnowledgeEvent} from '../../../lib/knowledge-events.mjs';
export const dynamic='force-dynamic';
async function handler(request:Request){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/billing/requests'))return handleBillingRequests(request,await runtimeEnv());
 if(url.pathname.startsWith('/api/order-admin'))return handleOrderAdmin(request,await runtimeEnv());
 if(url.pathname.startsWith('/api/editorial')||url.pathname==='/api/feedback')return handleEditorial(request,await runtimeEnv());
 if(url.pathname==='/api/knowledge-events')return handleKnowledgeEvent(request,await runtimeEnv());
 if(url.pathname==='/api/internal/integration-check')return integrationCheck(request,await runtimeEnv());
 if(url.pathname.startsWith('/api/commerce/'))return handlePdfCommerce(request,await runtimeEnv());
 if(url.pathname==='/api/search'&&request.method==='GET'){
  const q=url.searchParams.get('q')||'';
  const {knowledgeNodes,sources}=await loadEditorialContent((await runtimeEnv()).DB);
  return Response.json(q.length>120?{code:'INVALID_QUERY',message:'Use at most 120 characters.'}:{answers:publicSearch(knowledgeNodes,sources,q),status:'ready'},{status:q.length>120?400:200,headers:{'Cache-Control':'no-store'}});
 }
 if(['/api/checkout','/api/subscription/portal','/api/payments/webhook'].includes(url.pathname))return handlePayments(request,await runtimeEnv());
 if(/^\/api\/(orders|downloads)(\/|$)/.test(url.pathname))return Response.json({code:'PAYMENTS_CLOSED'},{status:503});
 const env=await runtimeEnv();
 if(url.pathname==='/api/chat/messages'&&request.method==='POST'&&request.headers.get('accept')==='text/event-stream')return checkedChatStream(()=>handleMember(request,env));
 return handleMember(request,env);
}
export const GET=handler;
export const POST=handler;
export const PATCH=handler;
