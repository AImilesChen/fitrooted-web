import {NextRequest,NextResponse} from 'next/server';
import {searchAnswers} from '../../../lib/routes.mjs';
import {checkWriteOrigin,readBoundedJson,RequestError} from '../../../lib/request-guards.mjs';
const reply=(status:number,body:object)=>NextResponse.json({request_id:crypto.randomUUID(),...body},{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:NextRequest){const p=request.nextUrl.pathname;
if(p==='/api/search'){const q=request.nextUrl.searchParams.get('q')||'';if(q.length>120)return reply(400,{code:'INVALID_QUERY',message:'Use at most 120 characters.',retryable:false});return reply(200,{answers:searchAnswers(q),status:'awaiting_editorial_review'});}
if(p==='/api/auth/session')return reply(200,{authenticated:false,user:null});
if(/^\/api\/(chat\/requests|data\/requests)\/[^/]+$/.test(p))return reply(401,{code:'AUTH_REQUIRED',message:'Sign in is required.',retryable:false});
return reply(404,{code:'NOT_FOUND',message:'Endpoint not found.',retryable:false});}
export async function POST(request:NextRequest){const p=request.nextUrl.pathname;
if(p==='/api/payments/webhook')return reply(503,{code:'SERVICE_UNAVAILABLE',message:'Payments are not configured.',retryable:true});
if(['/api/feedback','/api/auth/login','/api/auth/google'].includes(p)){
try{checkWriteOrigin(request);await readBoundedJson(request);}catch(error){if(error instanceof RequestError)return reply(error.status,{code:error.code,message:error.message,retryable:false});throw error;}
return reply(503,{code:'SERVICE_UNAVAILABLE',message:'This service is not open yet.',retryable:false});}
if(/^\/api\/(checkout|chat\/messages|profile\/confirm|plans\/propose|plans\/[^/]+\/confirm|logs(?:\/parse)?|reviews|subscription\/cancel|downloads\/[^/]+|data\/(export|delete)|consents\/withdraw|orders\/[^/]+\/(withdraw|refund-requests)|chat\/requests\/[^/]+\/cancel)$/.test(p))return reply(401,{code:'AUTH_REQUIRED',message:'Sign in is required. No changes were made.',retryable:false});
return reply(404,{code:'NOT_FOUND',message:'Endpoint not found.',retryable:false});}
export async function PATCH(request:NextRequest){if(request.nextUrl.pathname==='/api/logs')return reply(401,{code:'AUTH_REQUIRED',message:'Sign in is required. No changes were made.',retryable:false});return new NextResponse(null,{status:405,headers:{Allow:'GET, POST','Cache-Control':'no-store'}});}
