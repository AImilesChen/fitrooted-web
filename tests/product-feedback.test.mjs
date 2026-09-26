import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {submitProductFeedback,listOwnProductFeedback,listProductFeedbackForAdmin,updateProductFeedback} from '../lib/product-feedback.mjs';

function fixture(){
 const sql=new DatabaseSync(':memory:');
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 for(const id of ['alice','bob','admin'])sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id+'@example.com','2026-09-26T10:00:00Z');
 const prepare=query=>({bind:(...values)=>({run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}}),first:async()=>sql.prepare(query).get(...values)||null,all:async()=>({results:sql.prepare(query).all(...values)})})});
 return {sql,prepare};
}

test('member feedback is owner scoped and its review response is user visible',async()=>{
 const db=fixture();
 const created=await submitProductFeedback(db,'alice',{category:'bug',area:'progress',message:'The saved activity did not appear after I confirmed it.'});
 assert.equal((await listOwnProductFeedback(db,'bob')).length,0);
 assert.equal((await listOwnProductFeedback(db,'alice'))[0].status,'open');
 const queue=await listProductFeedbackForAdmin(db);
 assert.equal(queue[0].email,'alice@example.com');
 await updateProductFeedback(db,'admin',{id:created.item.id,status:'resolved',resolution:'We fixed the refresh problem. Please try the activity log again.'});
 const item=(await listOwnProductFeedback(db,'alice'))[0];
 assert.equal(item.status,'resolved');
 assert.match(item.resolution,/fixed the refresh/);
 db.sql.close();
});

test('feedback rejects invalid types, short messages and too many open items',async()=>{
 const db=fixture();
 await assert.rejects(()=>submitProductFeedback(db,'alice',{category:'medical',area:'progress',message:'This message is otherwise long enough.'}),/valid feedback type/);
 await assert.rejects(()=>submitProductFeedback(db,'alice',{category:'bug',area:'progress',message:'Too short'}),/between 10 and 2,000/);
 for(let index=0;index<10;index++)await submitProductFeedback(db,'alice',{category:'suggestion',area:'my_fitrooted',message:`Suggestion number ${index} needs a clearer next action.`});
 await assert.rejects(()=>submitProductFeedback(db,'alice',{category:'other',area:'other',message:'One more pending item should be rejected.'}),/10 items awaiting review/);
 db.sql.close();
});
