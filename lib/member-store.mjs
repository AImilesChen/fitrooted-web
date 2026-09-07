import {DomainError} from './member-domain.mjs';
export const stamp=()=>new Date().toISOString();
export async function sha256(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');}
export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
export function cookieValue(request,name){return request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'';}
export function secureCookie(name,value,seconds){return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`;}
export async function sessionFor(db,request){
 if(!db)return null;
 const token=cookieValue(request,'__Host-fitrooted');if(!/^[a-f0-9]{64}$/.test(token))return null;
 return db.prepare('SELECT u.*, s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(await sha256(token),stamp()).first();
}
export async function rateLimit(db,key,max=12){
 const bucket=Math.floor(Date.now()/60000);const k=key+':'+bucket;
 const row=await db.prepare('INSERT INTO rate_limits(key,hits,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits').bind(k,new Date(Date.now()+120000).toISOString()).first();
 if(row.hits>max)throw new DomainError('RATE_LIMITED','Please wait a minute before trying again.',429);
}
export async function cleanExpired(db){
 const now=stamp();await db.batch([
 db.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now),db.prepare('DELETE FROM oauth_states WHERE expires_at<?').bind(now),db.prepare('DELETE FROM rate_limits WHERE expires_at<?').bind(now),
 db.prepare("UPDATE ai_requests SET status='failed', code='INTERRUPTED' WHERE status='pending' AND expires_at<?").bind(now),
 db.prepare('DELETE FROM conversations WHERE created_at<?').bind(new Date(Date.now()-90*86400000).toISOString()),
 db.prepare('UPDATE ai_requests SET response=NULL WHERE created_at<?').bind(new Date(Date.now()-90*86400000).toISOString())]);
}
export async function reserveTask(db,userId,id,kind){
 const old=await db.prepare('SELECT * FROM ai_requests WHERE id=?').bind(id).first();
 if(old){if(old.user_id!==userId)throw new DomainError('INVALID_REQUEST','Use a new request identifier.',409);return {existing:old};}
 await cleanExpired(db);
 const now=stamp(),day=now.slice(0,10),expires=new Date(Date.now()+180000).toISOString();
 try{
 const result=await db.prepare(`INSERT INTO ai_requests(id,user_id,status,kind,created_at,expires_at)
 SELECT ?,?,'pending',?,?,? WHERE (SELECT COUNT(*) FROM ai_requests WHERE user_id=? AND status IN ('pending','complete'))<5
 AND (SELECT COUNT(*) FROM ai_requests WHERE user_id=? AND status IN ('pending','complete') AND created_at>=?)<30`).bind(id,userId,kind,now,expires,userId,userId,day).run();
 if(!result.meta.changes)throw new DomainError('QUOTA_EXCEEDED','Your five trial tasks have been used. Reading and manual records remain available. Paid plans are not open.',429);
 }catch(error){if(error instanceof DomainError)throw error;const pending=await db.prepare("SELECT id FROM ai_requests WHERE user_id=? AND status='pending'").bind(userId).first();if(pending)throw new DomainError('GENERATION_IN_PROGRESS','An answer is already being prepared. Wait before asking again.',409);throw error;}
 return {existing:null};
}
