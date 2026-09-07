import {createRemoteJWKSet,jwtVerify} from 'jose';
import {DomainError} from './member-domain.mjs';
import {cookieValue,randomToken,sha256,stamp,secureCookie} from './member-store.mjs';
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
export const authReady=env=>env.AUTH_ENABLED==='true'&&env.PRIVACY_READY==='true'&&!!env.DB&&!!env.GOOGLE_CLIENT_ID&&!!env.GOOGLE_CLIENT_SECRET&&env.SITE_URL==='https://fitrooted.com';
export async function beginGoogle(env){
 const state=randomToken(),verifier=randomToken(),nonce=randomToken();
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
 const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 await env.DB.prepare('INSERT INTO oauth_states(state_hash,verifier,nonce,expires_at) VALUES(?,?,?,?)').bind(await sha256(state),verifier,nonce,new Date(Date.now()+600000).toISOString()).run();
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 url.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:env.SITE_URL+'/api/auth/callback/google',response_type:'code',scope:'openid email',state,nonce,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}).toString();
 return {url:url.toString(),cookie:secureCookie('__Host-fitrooted-oauth',state,600)};
}
export async function finishGoogle(env,request){
 const url=new URL(request.url),state=url.searchParams.get('state'),code=url.searchParams.get('code');
 if(!state||state!==cookieValue(request,'__Host-fitrooted-oauth')||!code||code.length>4096)throw new DomainError('LOGIN_FAILED','Login could not be verified. Start again.',400);
 // DELETE RETURNING consumes the browser-bound state exactly once, including token-exchange failures.
 const saved=await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash=? AND expires_at>? RETURNING verifier,nonce').bind(await sha256(state),stamp()).first();
 if(!saved)throw new DomainError('LOGIN_EXPIRED','This sign-in attempt expired. Start again.',400);
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,code,code_verifier:saved.verifier,redirect_uri:env.SITE_URL+'/api/auth/callback/google'}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new DomainError('LOGIN_FAILED','Google sign-in could not be completed. Try again.',502);
 const data=await response.json();
 const {payload}=await jwtVerify(data.id_token,keys,{issuer:['https://accounts.google.com','accounts.google.com'],audience:env.GOOGLE_CLIENT_ID,algorithms:['RS256'],maxTokenAge:'10m'});
 if(payload.nonce!==saved.nonce||payload.email_verified!==true||typeof payload.sub!=='string'||typeof payload.email!=='string'||(payload.azp&&payload.azp!==env.GOOGLE_CLIENT_ID))throw new DomainError('LOGIN_FAILED','Google identity could not be verified.',400);
 await env.DB.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email').bind(crypto.randomUUID(),payload.sub,payload.email,stamp()).run();
 const user=await env.DB.prepare('SELECT id FROM users WHERE google_sub=?').bind(payload.sub).first();
 const token=randomToken();await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').bind(await sha256(token),user.id,new Date(Date.now()+7*86400000).toISOString(),randomToken()).run();
 return secureCookie('__Host-fitrooted',token,7*86400);
}
