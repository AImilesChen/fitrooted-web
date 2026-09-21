import {DomainError} from './member-domain.mjs';
import {catalogProduct} from './commerce-catalog.mjs';
import {subscriptionEntitlement} from './payments.mjs';

const publicSection=section=>({id:section.id,title:section.title,purpose:section.purpose});
export async function ownedKits(db,userId){
 const rows=await db.prepare("SELECT product_id,product_version,granted_at FROM commerce_entitlements WHERE user_id=? AND status='active' ORDER BY granted_at DESC").bind(userId).all();
 return rows.results.map(row=>{const product=catalogProduct(row.product_id);if(!product||!['kit','toolkit','bundle'].includes(product.kind)||product.version!==row.product_version)return null;return {id:product.id,title:product.title,version:product.version,granted_at:row.granted_at,sections:(product.sections||[]).map(publicSection)};}).filter(Boolean);
}
export async function resolveKitAiContext(db,userId,{kit_id,kit_section_id},now=new Date()){
 if(typeof kit_id!=='string'||typeof kit_section_id!=='string'||!/^[a-z0-9-]{1,80}$/.test(kit_id)||!/^[a-z0-9-]{1,80}$/.test(kit_section_id))throw new DomainError('INVALID_KIT_CONTEXT','Choose a purchased Kit section.',400);
 const membership=await subscriptionEntitlement(db,userId,now);if(!membership.active)throw new DomainError('MEMBERSHIP_REQUIRED','An active Membership is required to ask AI about a purchased Kit. Your files remain available without Membership.',403);
 const right=await db.prepare("SELECT product_version FROM commerce_entitlements WHERE user_id=? AND product_id=? AND status='active' ORDER BY granted_at DESC LIMIT 1").bind(userId,kit_id).first();
 if(!right)throw new DomainError('KIT_NOT_OWNED','This purchased Kit is not available for this account.',404);
 const product=catalogProduct(kit_id);if(!product||product.version!==right.product_version||!['kit','toolkit','bundle'].includes(product.kind))throw new DomainError('KIT_UNAVAILABLE','This Kit version is not available for AI questions.',409);
 const section=(product.sections||[]).find(item=>item.id===kit_section_id);if(!section)throw new DomainError('KIT_SECTION_UNAVAILABLE','Choose a section from the purchased Kit.',404);
 return {product_id:product.id,product_title:product.title,product_version:product.version,section_id:section.id,section_title:section.title,section_purpose:section.purpose,allowed_slugs:[...section.knowledge]};
}
