import test from 'node:test';
import assert from 'node:assert/strict';
import {STARTING_DRAFT_KEY,startingOptions,startingAnswerProfiles,validateStartingPoint,recommendStartingPoint,scoreStartingAnswers,readStartingDraft,writeStartingDraft} from '../lib/starting-point.mjs';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';

const recommend=(input,deps={})=>recommendStartingPoint(input,{nodes:knowledgeNodes,sources,...deps});
const fixture={audience:'adult',goal:'start',barrier:'unsure',time:'under-15',setting:'home-none'};

test('requires the five bounded choices used by the three-step guide',()=>{
 assert.deepEqual(Object.keys(startingOptions),['goal','time','setting','barrier','audience']);
 assert.equal(startingOptions.goal.length,5);
 assert.equal(startingOptions.barrier.length,6);
 assert.ok(validateStartingPoint(null).goal);
 assert.ok(validateStartingPoint({...fixture,time:'<script>'}).time);
 assert.deepEqual(validateStartingPoint(fixture),{});
 assert.ok(validateStartingPoint({...fixture,setting:'unknown'}).setting);
});

test('ranks published answers with the documented goal, barrier, setting, time and experience weights',()=>{
 const input={...fixture,setting:'unsure'};
 const ranked=scoreStartingAnswers(input,{nodes:knowledgeNodes,sources});
 const top=ranked[0];
 assert.equal(top.slug,'getting-started');
 assert.equal(top.score,11);
 assert.equal(top.score,(top.matches.goal?4:0)+(top.matches.barrier?3:0)+(top.matches.setting?2:0)+(top.matches.time?1:0)+(top.matches.experience?1:0));
 assert.deepEqual(scoreStartingAnswers(input,{nodes:knowledgeNodes,sources}),ranked);
 assert.ok(startingAnswerProfiles.every(profile=>knowledgeNodes.some(node=>node.slug===profile.slug)));
});

test('returns one real primary answer, transparent reasons, a source-backed next step and unique related questions',()=>{
 const result=recommend(fixture);
 const node=knowledgeNodes.find(item=>item.slug===result.primary.slug);
 assert.equal(result.status,'ready');
 assert.equal(result.primary.title,node.title);
 assert.equal(result.primary.nextStep,node.next);
 assert.equal(result.primary.readingMinutes,node.reading_minutes);
 assert.ok(result.primary.sourceCount>0);
 assert.deepEqual(result.explanation.map(item=>item.key),['goal','time','setting','barrier']);
 assert.ok(result.explanation.every(item=>item.label&&typeof item.matched==='boolean'));
 assert.ok(result.related.length>=2&&result.related.length<=3);
 assert.equal(new Set([result.primary.slug,...result.related.map(item=>item.slug)]).size,1+result.related.length);
});

test('changes the primary answer for materially different choices',()=>{
 assert.equal(recommend({...fixture,goal:'fat-loss'}).primary.slug,'realistic-fat-loss');
 assert.equal(recommend({...fixture,goal:'restart',barrier:'returning'}).primary.slug,'restart-after-break');
 assert.equal(recommend({...fixture,barrier:'consistency',time:'variable'}).primary.slug,'staying-consistent');
 assert.equal(recommend({...fixture,barrier:'time',setting:'unsure'}).primary.slug,'short-workouts');
 assert.equal(recommend({...fixture,setting:'outdoors'}).primary.slug,'walking-start');
});

test('never ranks withdrawn content and handles unsupported audiences',()=>{
 const outside=recommend({...fixture,audience:'outside'});
 assert.equal(outside.status,'unsupported');
 assert.equal(outside.browseHref,'/knowledge');
 assert.match(outside.message,/still browse/);
 assert.equal(recommend({...fixture,audience:'unknown'}).status,'incomplete');
 const first=recommend(fixture).primary.slug;
 const withTopWithdrawn=knowledgeNodes.map(node=>node.slug===first?{...node,status:'withdrawn'}:node);
 const reranked=recommend(fixture,{nodes:withTopWithdrawn});
 assert.equal(reranked.status,'ready');
 assert.notEqual(reranked.primary.slug,first);
 assert.equal(recommend(fixture,{sources:sources.map(source=>({...source,withdrawn_at:'2026-09-07'}))}).status,'unsupported');
});

test('all 600 valid choice combinations resolve to checked, non-duplicated content',()=>{
 for(const [goal] of startingOptions.goal)for(const [time] of startingOptions.time)for(const [setting] of startingOptions.setting)for(const [barrier] of startingOptions.barrier){
  const result=recommend({goal,time,setting,barrier,audience:'adult'});
  assert.equal(result.status,'ready',`${goal}/${time}/${setting}/${barrier}`);
  assert.ok(result.primary.sourceCount>0);
  assert.ok(result.primary.nextStep);
  assert.equal(new Set([result.primary.slug,...result.related.map(item=>item.slug)]).size,1+result.related.length);
 }
});

test('session draft restores a complete result after sign-in without accepting fabricated choices',()=>{
 let saved='';const storage={getItem:key=>key===STARTING_DRAFT_KEY?saved:null,setItem:(_,value)=>saved=value};
 assert.equal(writeStartingDraft(storage,{values:fixture,step:2,showResult:true}),true);
 assert.deepEqual(readStartingDraft(storage),{values:fixture,step:2,showResult:true});
 saved=JSON.stringify({version:2,step:99,showResult:true,values:{...fixture,time:'invented'}});
 const invalid=readStartingDraft(storage);
 assert.equal(invalid.step,2);
 assert.equal(invalid.showResult,false);
 assert.equal(invalid.values.time,undefined);
 saved=JSON.stringify({version:2,step:2,showResult:true,values:{...fixture,audience:'outside'}});
 assert.equal(readStartingDraft(storage).showResult,false);
});
