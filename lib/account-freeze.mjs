import {DomainError} from './member-domain.mjs';
export async function assertAccountActive(db,userId){
 const user=await db.prepare('SELECT id FROM users WHERE id=?').bind(userId).first();
 if(!user)throw new DomainError('AUTH_REQUIRED','This account session is no longer active.',401);
 const request=await db.prepare("SELECT id FROM account_deletion_requests WHERE user_id=? AND status IN ('pending','retry')").bind(userId).first();
 if(request)throw new DomainError('ACCOUNT_DELETION_PENDING','Account deletion is pending. New AI tasks and purchases are paused; you can export data, manage billing or retry deletion.',409);
}
