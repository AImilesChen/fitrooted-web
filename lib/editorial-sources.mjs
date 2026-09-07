import {sources} from './editorial-content.mjs';
import {DomainError} from './member-domain.mjs';
import {stamp} from './member-store.mjs';
const fail=(message,code='INVALID_SOURCE',status=400)=>{throw new DomainError(code,message,status);};
const validText=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const rows=async statement=>(await statement.all()).results||[];
const audit=(db,action,id,actor,note)=>db.prepare('INSERT INTO editorial_audit(id,action,target,actor,note,created_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),action,id,actor,note,stamp());
export async function loadSourceRegistry(db,base=sources){
 if(!db)return base;
 const [versions,controls]=await Promise.all([
  rows(db.prepare("SELECT v.source_json,v.reviewed_at FROM editorial_source_versions v JOIN editorial_source_heads h ON h.published_version_id=v.id WHERE v.status='published'").bind()),
  rows(db.prepare('SELECT source_id,withdrawn,updated_at FROM editorial_source_controls').bind()),
 ]);
 const registry=new Map(base.map(source=>[source.id,source]));
 for(const version of versions){const source=JSON.parse(version.source_json);registry.set(source.id,{...source,checked_at:version.reviewed_at});}
 return [...registry.values()].map(source=>{const state=controls.find(control=>control.source_id===source.id);return state?.withdrawn?{...source,withdrawn_at:state.updated_at}:source;});
}
export function validateEditorialSource(input,id,existing){
 if(typeof id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||id.length>100)fail('Use a short lower-case source ID.');
 if(!input||typeof input!=='object'||Array.isArray(input))fail('A source object is required.');
 for(const key of ['title','author','edition','publisher'])if(!validText(input[key],300))fail(`Check source ${key}.`);
 if(!['book','official_guidance','author_guidance','research_paper'].includes(input.type))fail('Choose an explicit source type.');
 if(!validText(input.access_basis,2400))fail('Document the actual access and usage basis; do not store private credentials.');
 let url;try{url=new URL(input.url);if(url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.')||['localhost','127.0.0.1','0.0.0.0'].includes(url.hostname))throw new Error();}catch{fail('Use an HTTPS link to the source, without credentials.');}
 if(existing&&new URL(existing.url).origin!==url.origin)fail('Use a new source ID for an edition or source on a different origin; do not silently change existing claim links.');
 if(input.year!==undefined&&(!Number.isInteger(input.year)||input.year<1000||input.year>new Date().getUTCFullYear()))fail('Check the publication year or omit it if unknown.');
 if(input.expiry!==undefined&&(!Number.isFinite(Date.parse(input.expiry))||Date.parse(input.expiry)<=Date.now()))fail('Rights expiry must be in the future, or omitted.');
 return {id,type:input.type,displayType:input.type==='book'?'Book or guideline handbook':input.type==='author_guidance'?'Author’s public explanation':input.type==='research_paper'?'Research paper':'Public guidance',title:input.title.trim(),author:input.author.trim(),edition:input.edition.trim(),publisher:input.publisher.trim(),url:url.href,...(input.year!==undefined?{year:input.year}:{}),...(input.expiry!==undefined?{expiry:input.expiry}:{}),rights_status:'approved',usage_scope:['public_explanation'],access_basis:input.access_basis.trim(),checked_at:stamp()};
}
export async function saveSourceDraft(db,actor,{source_id,base_revision,source}){
 if(!Number.isInteger(base_revision)||base_revision<0)fail('Reload the source revision.');
 const register=await loadSourceRegistry(db);const clean=validateEditorialSource(source,source_id,register.find(item=>item.id===source_id));
 const id=crypto.randomUUID(),now=stamp();const result=await db.batch([
  db.prepare('INSERT OR IGNORE INTO editorial_source_heads(source_id,revision,updated_at) VALUES(?,0,?)').bind(source_id,now),
  db.prepare("INSERT INTO editorial_source_versions(id,source_id,revision,source_json,status,created_by,created_at) SELECT ?,source_id,revision+1,?,'draft',?,? FROM editorial_source_heads WHERE source_id=? AND revision=?").bind(id,JSON.stringify({...clean,rights_status:'pending',usage_scope:[],checked_at:''}),actor,now,source_id,base_revision),
  db.prepare('UPDATE editorial_source_heads SET revision=revision+1,updated_at=? WHERE source_id=? AND revision=? AND EXISTS(SELECT 1 FROM editorial_source_versions WHERE id=?)').bind(now,source_id,base_revision,id),
 ]);
 if(!result[1]?.meta?.changes)fail('A newer source draft exists. Reload.','REVISION_CONFLICT',409);
 await audit(db,'source_draft',id,actor,'Saved immutable source draft.').run();return {id,revision:base_revision+1,status:'draft'};
}
export async function reviewSourceDraft(db,actor,{id,confirm,review_note}){
 if(confirm!==true||!validText(review_note,1000))fail('Confirm actual access, accurate bibliography and rights with a review note.');
 const version=await db.prepare('SELECT v.*,h.revision AS current_revision FROM editorial_source_versions v JOIN editorial_source_heads h ON h.source_id=v.source_id WHERE v.id=?').bind(id).first();
 if(!version||version.status!=='draft'||version.revision!==version.current_revision)fail('Review the latest source draft.','REVISION_CONFLICT',409);
 const register=await loadSourceRegistry(db);const reviewed=validateEditorialSource(JSON.parse(version.source_json),version.source_id,register.find(item=>item.id===version.source_id));
 const result=await db.prepare("UPDATE editorial_source_versions SET status='reviewed',source_json=?,reviewed_by=?,reviewed_at=?,review_note=? WHERE id=? AND status='draft' AND revision=(SELECT revision FROM editorial_source_heads WHERE source_id=editorial_source_versions.source_id)").bind(JSON.stringify(reviewed),actor,stamp(),review_note.trim(),id).run();
 if(!result.meta?.changes)fail('The source draft changed. Reload.','REVISION_CONFLICT',409);
 await audit(db,'source_review',id,actor,review_note.trim()).run();return {ok:true};
}
export async function publishSourceDraft(db,actor,{id,confirm}){
 if(confirm!==true)fail('Confirm publication of the reviewed source record.');
 const version=await db.prepare('SELECT v.*,h.revision AS current_revision FROM editorial_source_versions v JOIN editorial_source_heads h ON h.source_id=v.source_id WHERE v.id=?').bind(id).first();
 if(!version||version.status!=='reviewed'||version.revision!==version.current_revision)fail('Publish the latest reviewed source draft.','REVISION_CONFLICT',409);
 const register=await loadSourceRegistry(db);validateEditorialSource(JSON.parse(version.source_json),version.source_id,register.find(item=>item.id===version.source_id));
 const now=stamp();const result=await db.batch([
  db.prepare("UPDATE editorial_source_versions SET status='published',published_by=?,published_at=? WHERE id=? AND status='reviewed' AND revision=(SELECT revision FROM editorial_source_heads WHERE source_id=editorial_source_versions.source_id)").bind(actor,now,id),
  db.prepare("UPDATE editorial_source_heads SET published_version_id=?,updated_at=? WHERE source_id=? AND revision=? AND EXISTS(SELECT 1 FROM editorial_source_versions WHERE id=? AND status='published')").bind(id,now,version.source_id,version.revision,id),
 ]);
 if(!result[0]?.meta?.changes||!result[1]?.meta?.changes)fail('The source draft changed. Reload.','REVISION_CONFLICT',409);
 // Publishing edits never clears a prior withdrawal. Restoration is explicit.
 await audit(db,'source_publish',id,actor,'Published reviewed source record.').run();return {ok:true};
}
