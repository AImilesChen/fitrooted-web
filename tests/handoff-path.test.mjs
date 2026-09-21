import test from 'node:test';
import assert from 'node:assert/strict';
import {contextQuestion,keepStartingContext,readStartingContext} from '../lib/starting-context.mjs';
import {checkedChatStream,readChatStream} from '../lib/chat-stream.mjs';
import {publicEditorial} from '../lib/public-editorial.mjs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
test('starting draft only includes validated general choices and expires before reuse',()=>{
 const values={audience:'adult',goal:'start',barrier:'time',time:'under-15',setting:'home-none',secret:'private'};
 const question=contextQuestion(values);assert.match(question,/Less than 15 minutes/);assert.match(question,/Home · no equipment/);assert.doesNotMatch(question,/private/);
 let saved;const storage={setItem:(_,v)=>saved=v,getItem:()=>saved,removeItem:()=>saved=null};
 keepStartingContext(storage,question,'getting-started');assert.equal(readStartingContext(storage).question,question);assert.equal(readStartingContext(storage,Date.now()+3600001),null);assert.equal(saved,null);
 assert.equal(contextQuestion({...values,audience:'outside'}),'');
});
test('search handoff preserves an editable question without inventing an article or an unbounded lifetime',()=>{
 let saved;const storage={setItem:(_,v)=>saved=v,getItem:()=>saved,removeItem:()=>saved=null};
 keepStartingContext(storage,'How can I keep a routine?','');assert.equal(readStartingContext(storage).slug,'');assert.equal(readStartingContext(storage).question,'How can I keep a routine?');
 saved=JSON.stringify({question:'Question',slug:'',expires:'tomorrow'});assert.equal(readStartingContext(storage),null);
 keepStartingContext(storage,'Question','../../account');assert.equal(readStartingContext(storage),null);
});

test('verified stream completes with full source data; failed requests never leak answer chunks',async()=>{
 const completed={answer:'A checked answer.',sources:[{url:'/answers/getting-started'}]};let chunks='';const good=await readChatStream(checkedChatStream(async()=>Response.json(completed)),text=>chunks+=text);assert.equal(good.ok,true);assert.equal(chunks,completed.answer);assert.deepEqual(good.data.sources,completed.sources);
 let leaked=false;const bad=await readChatStream(checkedChatStream(async()=>Response.json({code:'OUT_OF_SCOPE'},{status:422})),()=>leaked=true);assert.equal(bad.ok,false);assert.equal(bad.status,422);assert.equal(leaked,false);
 await assert.rejects(()=>readChatStream(new Response('event: text\ndata: {"text":"incomplete"}\n\n',{headers:{'Content-Type':'text/event-stream'}})),/Incomplete stream/);
});
test('public editorial payload excludes private rights evidence and withdrawn source articles',()=>{
 const payload=publicEditorial({knowledgeNodes,sources:sources.map(s=>({...s,proof_ref:'private-proof',rights_owner:'private-owner'}))});assert.equal(payload.knowledgeNodes.length,31);assert.doesNotMatch(JSON.stringify(payload),/private-proof|private-owner|proof_ref/);
 const withdrawn=publicEditorial({knowledgeNodes,sources:sources.map(s=>({...s,withdrawn_at:'2026-09-07'}))});assert.equal(withdrawn.knowledgeNodes.length,0);
});
