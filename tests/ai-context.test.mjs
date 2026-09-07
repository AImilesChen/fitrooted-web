import test from 'node:test';
import assert from 'node:assert/strict';
import {answerQuestion,retrieve,modelJson} from '../lib/deepseek.mjs';
const book={id:'book',type:'book',title:'Fixture handbook',author:'Fixture author',edition:'1',url:'https://example.org/handbook.pdf',rights_status:'approved',usage_scope:['public_explanation']};
const node={id:'n',slug:'two-days-a-week',title:'Two workout days',description:'Arrange a repeatable exercise schedule.',keywords:['two days','2 days','schedule','workout'],quick:'Build a repeatable schedule.',applies:'General adult fitness.',sections:[{title:'Make room',text:'Use a manageable familiar appointment.',claims:['c']}],steps:['Choose a repeatable appointment.'],example:'A lunchtime walk is a FitRooted scheduling example.',pitfall:'Do not treat the example as a prescription.',next:'Pick an appointment.',status:'published',author:'Test',reviewer:'Test',reviewed_at:'2020-01-01',published_at:'2020-01-01',ai_retrieval_allowed:true,content_rights_status:'approved',claims:[{id:'c',source_id:'book',evidence_status:'verified',location:'Chapter 1, page 2',url:'https://example.org/handbook.pdf#page=2',support_note:'Fixture supports manageable appointments.',claim_type:'modern_evidence'}]};
const fixture=(overrides={})=>({nodes:[structuredClone(node)],sources:[structuredClone(book)],...overrides});
function provider(){const calls=[];const results=[{allowed:true},{answer:'As a scheduling suggestion, pick a familiar appointment.',source_ids:['n']},{safe:true,supported:true}];return {calls,call:async messages=>{calls.push(messages);return results.shift();}};}

test('unknown follow-up needs an article or a relevant prior user question',async()=>{
 const p=provider();await assert.rejects(()=>answerQuestion({},'What about that?',[],{},fixture({call:p.call})),e=>e.code==='SOURCE_UNAVAILABLE');assert.equal(p.calls.length,0);
 const answer=await answerQuestion({},'What about that?',[],{},fixture({call:p.call,contextSlug:node.slug}));assert.equal(answer.sources[0].url,'/answers/two-days-a-week');
 const history=[{question:'I have only 2 days for a workout',answer:'Prior AI answer is not evidence.'}];assert.equal(retrieve('Could I simplify it?',[node],[book],{history})[0].id,'n');
 assert.deepEqual(retrieve('Could I simplify it?',[node],[book],{history:[{question:'Unknown topic',answer:'Two workout days'}]}),[]);
});

test('original article sections and examples, exact original citations reach generation and review',async()=>{
 const p=provider();const output=await answerQuestion({},'What about that?',[],{minutes:10},fixture({call:p.call,contextSlug:node.slug}));
 const payload=JSON.parse(p.calls[1][1].content);assert.equal(payload.context_slug,node.slug);assert.equal(payload.evidence[0].content.sections[0].text,node.sections[0].text);assert.deepEqual(payload.evidence[0].content.steps,node.steps);assert.equal(payload.evidence[0].content.application_example,node.example);assert.equal(payload.evidence[0].claims[0].support_note,node.claims[0].support_note);
 assert.equal(output.evidence_sources[0].url,node.claims[0].url);assert.equal(output.evidence_sources[0].location,'Chapter 1, page 2');assert.deepEqual(output.source_ids,['n']);assert.equal(JSON.parse(p.calls[2][1].content).evidence[0].content.summary,node.quick);
});

test('AI permission is independent of public publication and article context cannot bypass withdrawal',async()=>{
 assert.deepEqual(retrieve('two days',[{...node,ai_retrieval_allowed:false}],[book],{contextSlug:node.slug}),[]);
 assert.deepEqual(retrieve('two days',[node],[{...book,withdrawn_at:'2026-01-01'}],{contextSlug:node.slug}),[]);
 assert.deepEqual(retrieve('two days',[{...node,claims:[{...node.claims[0],evidence_status:'pending'}]}],[book]),[]);
 const p=provider();await assert.rejects(()=>answerQuestion({},'What about that?',[],{},fixture({call:p.call,contextSlug:'../../secrets'})),e=>e.code==='SOURCE_UNAVAILABLE');assert.equal(p.calls.length,0);
});

test('model cannot add citation URLs or cite nonselected IDs; validator checks cited subset',async()=>{
 const other={...node,id:'other',slug:'other-schedule',title:'Other workout schedule'};
 const p=provider();const result=await answerQuestion({},'workout schedule',[],{},fixture({nodes:[node,other],call:p.call}));assert.equal(JSON.parse(p.calls[1][1].content).evidence.length,2);assert.deepEqual(JSON.parse(p.calls[2][1].content).evidence.map(n=>n.id),['n']);assert.equal(result.sources.length,1);
 const answers=[{allowed:true},{answer:'An answer.',source_ids:['not-selected']}];await assert.rejects(()=>answerQuestion({},'workout schedule',[],{},fixture({call:async()=>answers.shift()})),e=>e.code==='GENERATION_FAILED');
 const q=provider();const altered={...node,claims:[{...node.claims[0],url:'https://evil.example/spoof'}]};const safe=await answerQuestion({},'workout schedule',[],{},fixture({nodes:[altered],call:q.call}));assert.equal(safe.evidence_sources[0].url,undefined);
});

test('JSON primitives and unsafe provider verdicts never produce a completed answer',async()=>{
 await assert.rejects(()=>modelJson({DEEPSEEK_API_KEY:'fixture'},[],100,async()=>Response.json({choices:[{finish_reason:'stop',message:{content:'null'}}]})),e=>e.code==='GENERATION_FAILED');
 const answers=[{allowed:true},{answer:'An answer.',source_ids:['n']},{safe:true,supported:false}];await assert.rejects(()=>answerQuestion({},'workout schedule',[],{},fixture({call:async()=>answers.shift()})),e=>e.code==='GENERATION_FAILED');
});
