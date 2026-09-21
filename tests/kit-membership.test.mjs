import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {ownedKits,resolveKitAiContext} from '../lib/kit-membership.mjs';
import {flagshipKit} from '../lib/commerce-catalog.mjs';

async function fixture(){
 const sql=new DatabaseSync(':memory:');
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const DB={
  sql,
  prepare(query){return {bind(...values){return {
   first:async()=>sql.prepare(query).get(...values)||null,
   all:async()=>({results:sql.prepare(query).all(...values)}),
   run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})
  };}};}
 };
 for(const id of ['alice','bob'])sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id+'@example.org','2026-09-21');
 return DB;
}
function membership(db,userId='alice',cancelAtEnd=0){const now=Math.floor(Date.now()/1000);db.sql.prepare('INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at,plan_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('sub_'+userId,userId,'cus_'+userId,'price_fixture','active',1,now-60,now+3600,cancelAtEnd,1,'2026-09-21','standard');}
function entitlement(db,{userId='alice',status='active',version=flagshipKit.version}={}){db.sql.prepare('INSERT INTO commerce_entitlements(id,user_id,product_id,product_version,status,granted_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),userId,flagshipKit.id,version,status,'2026-09-21');}

test('owned Kits expose only active compatible product metadata to the owner',async()=>{const db=await fixture();entitlement(db);entitlement(db,{userId:'bob'});entitlement(db,{status:'revoked'});const kits=await ownedKits(db,'alice');assert.equal(kits.length,1);assert.equal(kits[0].id,flagshipKit.id);assert.equal(kits[0].sections.length,6);assert.deepEqual(Object.keys(kits[0].sections[0]).sort(),['id','purpose','title']);assert.equal((await ownedKits(db,'bob')).length,1);db.sql.close();});

test('Kit-aware AI requires both active Membership and active Kit ownership',async()=>{const db=await fixture();entitlement(db);await assert.rejects(()=>resolveKitAiContext(db,'alice',{kit_id:flagshipKit.id,kit_section_id:'strength-foundations'}),error=>error.code==='MEMBERSHIP_REQUIRED'&&error.status===403);membership(db);const context=await resolveKitAiContext(db,'alice',{kit_id:flagshipKit.id,kit_section_id:'strength-foundations'});assert.equal(context.product_title,flagshipKit.title);assert.equal(context.section_title,'Strength foundations');assert.deepEqual(context.allowed_slugs,['strength-and-cardio','home-equipment','two-days-a-week']);await assert.rejects(()=>resolveKitAiContext(db,'bob',{kit_id:flagshipKit.id,kit_section_id:'strength-foundations'}),error=>error.code==='MEMBERSHIP_REQUIRED');membership(db,'bob');await assert.rejects(()=>resolveKitAiContext(db,'bob',{kit_id:flagshipKit.id,kit_section_id:'strength-foundations'}),error=>error.code==='KIT_NOT_OWNED'&&error.status===404);db.sql.close();});

test('section, version and revocation boundaries fail closed while cancel-at-period-end stays active',async()=>{const db=await fixture();membership(db,'alice',1);entitlement(db);await assert.rejects(()=>resolveKitAiContext(db,'alice',{kit_id:flagshipKit.id,kit_section_id:'not-a-section'}),error=>error.code==='KIT_SECTION_UNAVAILABLE');db.sql.prepare("UPDATE commerce_entitlements SET status='revoked'").run();await assert.rejects(()=>resolveKitAiContext(db,'alice',{kit_id:flagshipKit.id,kit_section_id:'understand-fat-loss'}),error=>error.code==='KIT_NOT_OWNED');db.sql.prepare('DELETE FROM commerce_entitlements').run();db.sql.prepare("INSERT INTO commerce_product_versions(product_id,version,amount_cents,currency,release_status) VALUES(?,?,?,?,?)").run(flagshipKit.id,'0.9',1400,'usd','legacy');entitlement(db,{version:'0.9'});await assert.rejects(()=>resolveKitAiContext(db,'alice',{kit_id:flagshipKit.id,kit_section_id:'understand-fat-loss'}),error=>error.code==='KIT_UNAVAILABLE');db.sql.close();});
