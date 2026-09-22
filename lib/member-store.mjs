import {subscriptionEntitlement} from './payments.mjs';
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
export async function accountUsage(db,userId){
 const entitlement=await subscriptionEntitlement(db,userId);
 const trial=await db.prepare("SELECT COUNT(*) AS used FROM ai_requests WHERE user_id=? AND billing_period IS NULL AND kind<>'weekly_review' AND status IN ('pending','complete')").bind(userId).first();
 const trialReview=await db.prepare("SELECT COUNT(*) AS used FROM ai_requests WHERE user_id=? AND billing_period IS NULL AND kind='weekly_review' AND status IN ('pending','complete')").bind(userId).first();
 const period=entitlement.active?entitlement.period_start:null;
 const current=await db.prepare("SELECT COUNT(*) AS used FROM ai_requests WHERE user_id=? AND billing_period IS ? AND status IN ('pending','complete')").bind(userId,period).first();
 const trialRemaining=Math.max(0,5-trial.used),paidRemaining=Math.max(0,entitlement.limit-current.used);
 return {trial_remaining:trialRemaining,trial_review_remaining:Math.max(0,1-trialReview.used),ai_remaining:entitlement.active?paidRemaining:trialRemaining,entitlement:{...entitlement,remaining:entitlement.active?paidRemaining:trialRemaining}};
}
export async function reserveTask(db,userId,id,kind){
 await cleanExpired(db);
 const old=await db.prepare('SELECT * FROM ai_requests WHERE id=?').bind(id).first();
 if(old){if(old.user_id!==userId)throw new DomainError('INVALID_REQUEST','Use a new request identifier.',409);return {existing:old};}
 const now=stamp(),day=now.slice(0,10),expires=new Date(Date.now()+300000).toISOString();
 const entitlement=await subscriptionEntitlement(db,userId);const period=entitlement.active?entitlement.period_start:null,trialReview=!entitlement.active&&kind==='weekly_review';
 try{
 const quotaSql=entitlement.active?"billing_period IS ?":"billing_period IS NULL AND "+(trialReview?"kind='weekly_review'":"kind<>'weekly_review'");
 const quotaLimit=entitlement.active?entitlement.limit:trialReview?1:5;
 const quotaBindings=entitlement.active?[userId,period,quotaLimit]:[userId,quotaLimit];
 const result=await db.prepare(`INSERT INTO ai_requests(id,user_id,status,kind,created_at,expires_at,billing_period)
 SELECT ?,?,'pending',?,?,?,? WHERE (SELECT COUNT(*) FROM ai_requests WHERE user_id=? AND ${quotaSql} AND status IN ('pending','complete'))<?
 AND (SELECT COUNT(*) FROM ai_requests WHERE user_id=? AND status IN ('pending','complete') AND created_at>=?)<30 AND (? IS NULL OR EXISTS(SELECT 1 FROM subscriptions WHERE user_id=? AND status='active' AND paid=1 AND current_period_start=? AND current_period_end>?))`).bind(id,userId,kind,now,expires,period,...quotaBindings,userId,day,period,userId,period?Math.floor(new Date(period).getTime()/1000):0,Math.floor(Date.now()/1000)).run();
 if(!result.meta.changes)throw new DomainError('QUOTA_EXCEEDED','Your available AI tasks or daily limit have been reached. Check Membership for your remaining allowance. Reading and saved records remain available.',429);
 }catch(error){if(error instanceof DomainError)throw error;const pending=await db.prepare("SELECT id FROM ai_requests WHERE user_id=? AND status='pending'").bind(userId).first();if(pending)throw new DomainError('GENERATION_IN_PROGRESS','An answer is already being prepared. Wait before asking again.',409);throw error;}
 return {existing:null};
}
