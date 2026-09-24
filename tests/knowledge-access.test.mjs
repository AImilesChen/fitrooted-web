import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {handleKnowledgeEvent} from '../lib/knowledge-events.mjs';
import {knowledgeViewer,loadKnowledgePolicies,projectKnowledge} from '../lib/knowledge-access.mjs';

const editorial={knowledgeNodes,sources};
function dbAdapter(){
 const sql=new DatabaseSync(':memory:');
 for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
 const prepare=query=>({
  bind(...values){
   return {
    first:async()=>sql.prepare(query).get(...values)||null,
    all:async()=>({results:sql.prepare(query).all(...values)}),
    run:async()=>{const result=sql.prepare(query).run(...values);return {meta:{changes:Number(result.changes)}};},
   };
  },
 });
 return {sql,prepare};
}
const bySlug=(projection,slug)=>projection.knowledgeNodes.find(item=>item.slug===slug);

test('guest projection contains a useful preview but never serializes paid answer depth',()=>{
 const result=projectKnowledge(editorial,{status:'guest'});
 const preview=bySlug(result,'strength-and-cardio'),member=bySlug(result,'realistic-fat-loss'),publicAnswer=bySlug(result,'getting-started');
 const originalPreview=knowledgeNodes.find(item=>item.slug==='strength-and-cardio');
 assert.equal(preview.access_state,'locked');
 assert.equal(preview.access_tier,'preview');
 assert.ok(preview.quick);
 assert.ok(preview.source_preview?.title);
 assert.equal(preview.sections,undefined);
 assert.equal(preview.claims,undefined);
 assert.equal(JSON.stringify(preview).includes(originalPreview.sections[0].text),false);
 assert.equal(member.access_state,'locked');
 assert.equal(member.access_tier,'member');
 assert.equal(member.quick,undefined);
 assert.equal(publicAnswer.access_state,'full');
 assert.ok(publicAnswer.sections.length>0);
});

test('free accounts receive exactly three full samples; members receive all five paid samples',()=>{
 const samples=['strength-and-cardio','two-days-a-week','balanced-meals'];
 const gated=['restart-after-break','realistic-fat-loss'];
 const trial=projectKnowledge(editorial,{status:'trial'});
 for(const slug of samples)assert.equal(bySlug(trial,slug).access_state,'full');
 for(const slug of gated)assert.equal(bySlug(trial,slug).access_state,'locked');
 const member=projectKnowledge(editorial,{status:'member',plan:'standard'});
 for(const slug of [...samples,...gated])assert.equal(bySlug(member,slug).access_state,'full');
 const expired=projectKnowledge(editorial,{status:'expired'});
 for(const slug of [...samples,...gated])assert.equal(bySlug(expired,slug).access_state,'locked');
});

test('default Knowledge tiers keep an acquisition layer and make member depth the main library',()=>{
 const counts={public:0,preview:0,member:0};
 const guest=projectKnowledge(editorial,{status:'guest'});
 for(const item of guest.knowledgeNodes)counts[item.access_tier]++;
 assert.deepEqual(counts,{public:9,preview:17,member:5});
 assert.equal(guest.knowledgeNodes.filter(item=>item.access_state==='full').length,9);
 const trial=projectKnowledge(editorial,{status:'trial'});
 assert.equal(trial.knowledgeNodes.filter(item=>item.access_state==='full'&&item.access_tier!=='public').length,3);
});

test('a published article without a policy is member-only by default',()=>{
 const article={...knowledgeNodes[0],id:'new-unclassified',slug:'new-unclassified'};
 const guest=projectKnowledge({knowledgeNodes:[article],sources},{status:'guest'}).knowledgeNodes[0];
 assert.equal(guest.access_tier,'member');
 assert.equal(guest.access_state,'locked');
 assert.equal(guest.sections,undefined);
});

test('viewer state comes from server-side account and subscription records',async()=>{
 const DB=dbAdapter(),now=Math.floor(Date.now()/1000);
 DB.sql.prepare('INSERT INTO users(id,google_sub,email,created_at,adult_confirmed_at,consent_version) VALUES(?,?,?,?,?,?)').run('trial','trial','trial@example.com',new Date().toISOString(),new Date().toISOString(),'2026-09-07');
 assert.equal((await knowledgeViewer(DB,{id:'trial',adult_confirmed_at:'2026-09-21'})).status,'trial');
 DB.sql.prepare('INSERT INTO subscriptions(id,user_id,customer_id,price_id,status,paid,current_period_start,current_period_end,cancel_at_period_end,sync_version,updated_at,plan_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('sub','trial','cus','price','active',1,now-60,now+3600,0,1,new Date().toISOString(),'standard');
 assert.equal((await knowledgeViewer(DB,{id:'trial',adult_confirmed_at:'2026-09-21'})).status,'member');
 DB.sql.prepare("UPDATE subscriptions SET status='canceled'").run();
 assert.equal((await knowledgeViewer(DB,{id:'trial',adult_confirmed_at:'2026-09-21'})).status,'expired');
 assert.equal((await knowledgeViewer(DB,{id:'trial',adult_confirmed_at:null})).status,'setup');
 assert.equal((await knowledgeViewer(DB,null)).status,'guest');
 DB.sql.close();
});

test('knowledge policies load from migration and conversion events store only aggregate paywall data',async()=>{
 const DB=dbAdapter(),policies=await loadKnowledgePolicies(DB);
 assert.equal(policies.get('strength-and-cardio').trial_available,true);
 assert.equal(policies.get('realistic-fat-loss').access_tier,'member');
 const request=new Request('https://fitrooted.com/api/knowledge-events',{method:'POST',headers:{origin:'https://fitrooted.com','content-type':'application/json'},body:JSON.stringify({article_slug:'strength-and-cardio',event_type:'paywall_view'})});
 assert.equal((await handleKnowledgeEvent(request,{DB})).status,204);
 const stored={...DB.sql.prepare('SELECT article_slug,event_type,viewer_status FROM knowledge_conversion_events').get()};
 assert.deepEqual(stored,{article_slug:'strength-and-cardio',event_type:'paywall_view',viewer_status:'guest'});
 const columns=DB.sql.prepare('PRAGMA table_info(knowledge_conversion_events)').all().map(item=>item.name);
 assert.equal(columns.includes('user_id'),false);
 const rejected=await handleKnowledgeEvent(new Request('https://fitrooted.com/api/knowledge-events',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:JSON.stringify({article_slug:'strength-and-cardio',event_type:'paywall_view'})}),{DB});
 assert.equal(rejected.status,403);
 const publicAction=await handleKnowledgeEvent(new Request('https://fitrooted.com/api/knowledge-events',{method:'POST',headers:{origin:'https://fitrooted.com','content-type':'application/json'},body:JSON.stringify({article_slug:'getting-started',event_type:'next_step_open'})}),{DB});
 assert.equal(publicAction.status,204);
 assert.equal(DB.sql.prepare("SELECT COUNT(*) n FROM knowledge_conversion_events WHERE event_type='next_step_open'").get().n,1);
 DB.sql.close();
});
