import {DomainError} from './member-domain.mjs';
const retentionMs=90*86400000;
const cutoff=()=>new Date(Date.now()-retentionMs).toISOString();
function identifier(value){if(typeof value!=='string'||!value.length||value.length>128)throw new DomainError('INVALID_ACTION','Choose a saved answer from your account.');}
function serialise(row){if(!row)return null;return {id:row.id,conversation_id:row.conversation_id,question:row.question,answer:row.answer,sources:JSON.parse(row.sources),created_at:row.created_at,expires_at:new Date(new Date(row.source_created_at).getTime()+retentionMs).toISOString()};}
const selection=`SELECT a.id,a.conversation_id,a.question,a.answer,a.sources,a.created_at,c.created_at AS source_created_at
 FROM saved_actions a JOIN conversations c ON c.id=a.conversation_id AND c.user_id=a.user_id`;

// The caller supplies the authenticated user ID. All reads/writes independently scope to it.
// Snapshots expire with their source conversation; saving does not extend 90-day retention.
export async function saveAction(db,userId,conversationId){
 identifier(userId);identifier(conversationId);const earliest=cutoff();
 await db.prepare('DELETE FROM saved_actions WHERE user_id=? AND conversation_id IN (SELECT id FROM conversations WHERE user_id=? AND created_at<?)').bind(userId,userId,earliest).run();
 // The ownership, retention and capacity predicates run inside the same atomic insert.
 await db.prepare(`INSERT INTO saved_actions(id,user_id,conversation_id,question,answer,sources,created_at)
 SELECT ?,c.user_id,c.id,c.question,c.answer,c.sources,? FROM conversations c
 WHERE c.id=? AND c.user_id=? AND c.created_at>=?
 AND (SELECT COUNT(*) FROM saved_actions WHERE user_id=?)<20
 ON CONFLICT(user_id,conversation_id) DO NOTHING`).bind(crypto.randomUUID(),new Date().toISOString(),conversationId,userId,earliest,userId).run();
 const row=await db.prepare(selection+' WHERE a.user_id=? AND a.conversation_id=? AND c.created_at>=?').bind(userId,conversationId,earliest).first();
 if(row)return serialise(row);
 const source=await db.prepare('SELECT id FROM conversations WHERE id=? AND user_id=? AND created_at>=?').bind(conversationId,userId,earliest).first();
 if(!source)throw new DomainError('ANSWER_UNAVAILABLE','This answer is not available in your account.',404);
 throw new DomainError('SAVED_ACTION_LIMIT','You can save up to 20 answers. Remove one before saving another.',409);
}
export async function listActions(db,userId){identifier(userId);const result=await db.prepare(selection+' WHERE a.user_id=? AND c.created_at>=? ORDER BY a.created_at DESC,a.id DESC').bind(userId,cutoff()).all();return result.results.map(serialise);}
export async function deleteAction(db,userId,id){identifier(userId);identifier(id);await db.prepare('DELETE FROM saved_actions WHERE id=? AND user_id=?').bind(id,userId).run();return {deleted:true};}
export async function deleteConversation(db,userId,id){
 identifier(userId);identifier(id);
 // Clear the cached generated response too, but preserve trial usage and request identity.
 await db.batch([
  db.prepare('UPDATE ai_requests SET response=NULL WHERE user_id=? AND id IN (SELECT request_id FROM conversations WHERE id=? AND user_id=?)').bind(userId,id,userId),
  db.prepare('DELETE FROM conversations WHERE id=? AND user_id=?').bind(id,userId)
 ]);
 return {deleted:true};
}
