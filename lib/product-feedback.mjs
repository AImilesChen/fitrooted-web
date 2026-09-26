import {DomainError,exactKeys} from './member-domain.mjs';
import {stamp} from './member-store.mjs';

export const productFeedbackCategories=Object.freeze(['suggestion','bug','content','other']);
export const productFeedbackAreas=Object.freeze(['my_fitrooted','progress','library','account','knowledge','shop','other']);
export const productFeedbackStatuses=Object.freeze(['open','in_review','resolved','dismissed']);

const text=value=>typeof value==='string'?value.trim():'';

export async function listOwnProductFeedback(db,userId){
 return (await db.prepare('SELECT id,category,area,message,status,resolution,created_at,updated_at FROM product_feedback WHERE user_id=? ORDER BY created_at DESC LIMIT 50').bind(userId).all()).results;
}

export async function submitProductFeedback(db,userId,data){
 exactKeys(data,['category','area','message']);
 const category=text(data.category),area=text(data.area),message=text(data.message);
 if(!productFeedbackCategories.includes(category)||!productFeedbackAreas.includes(area))throw new DomainError('INVALID_FEEDBACK','Choose a valid feedback type and area.');
 if(message.length<10||message.length>2000)throw new DomainError('INVALID_FEEDBACK','Write between 10 and 2,000 characters. Do not include health, password or payment information.');
 const open=await db.prepare("SELECT COUNT(*) AS total FROM product_feedback WHERE user_id=? AND status IN ('open','in_review')").bind(userId).first();
 if(Number(open?.total||0)>=10)throw new DomainError('FEEDBACK_LIMIT','You already have 10 items awaiting review. Please wait until one has been handled.',429);
 const id=crypto.randomUUID(),now=stamp();
 await db.prepare("INSERT INTO product_feedback(id,user_id,category,area,message,status,created_at,updated_at) VALUES(?,?,?,?,?,'open',?,?)").bind(id,userId,category,area,message,now,now).run();
 return {item:{id,category,area,message,status:'open',resolution:null,created_at:now,updated_at:now}};
}

export async function listProductFeedbackForAdmin(db){
 return (await db.prepare('SELECT f.id,f.category,f.area,f.message,f.status,f.resolution,f.created_at,f.updated_at,u.email FROM product_feedback f JOIN users u ON u.id=f.user_id ORDER BY CASE f.status WHEN \'open\' THEN 0 WHEN \'in_review\' THEN 1 ELSE 2 END,f.created_at DESC LIMIT 300').bind().all()).results;
}

export async function updateProductFeedback(db,adminId,data){
 exactKeys(data,['id','status','resolution']);
 const id=text(data.id),status=text(data.status),resolution=text(data.resolution);
 if(!id||!productFeedbackStatuses.includes(status)||status==='open')throw new DomainError('INVALID_FEEDBACK','Choose a valid feedback item and review status.');
 if(resolution.length<3||resolution.length>1000)throw new DomainError('INVALID_FEEDBACK','Add a short user-visible response between 3 and 1,000 characters.');
 const result=await db.prepare('UPDATE product_feedback SET status=?,resolution=?,updated_at=? WHERE id=?').bind(status,resolution,stamp(),id).run();
 if(!result.meta.changes)throw new DomainError('NOT_FOUND','Feedback item not found.',404);
 return {id,status,reviewed_by:adminId};
}
