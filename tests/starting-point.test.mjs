import test from 'node:test';
import assert from 'node:assert/strict';
import {validateStartingPoint,recommendStartingPoint as recommend} from '../lib/starting-point.mjs';
import {firstAnswers,firstSources} from '../lib/first-answers.mjs';
const recommendStartingPoint=(input,deps={})=>recommend(input,{nodes:firstAnswers,sources:firstSources,...deps});
const fixture={audience:'adult',goal:'start',barrier:'unsure',time:'5',experience:'new',place:'home',equipment:'none'};
test('requires valid bounded choices and conditionally requires a habit reminder',()=>{
 assert.ok(validateStartingPoint(null).goal);
 assert.ok(validateStartingPoint({...fixture,time:'<script>'}).time);
 assert.deepEqual(validateStartingPoint(fixture),{});
 assert.ok(validateStartingPoint({...fixture,barrier:'consistency'}).anchor);
 assert.deepEqual(validateStartingPoint({...fixture,barrier:'consistency',anchor:'none'}),{});
});
test('matches different starting situations to checked answers without prescribing a workout dose',()=>{
 const novice=recommendStartingPoint(fixture);
 assert.equal(novice.answers[0].slug,'getting-started');
 assert.match(novice.timeNote,/not a complete workout target/);
 assert.equal(recommendStartingPoint({...fixture,goal:'restart'}).answers[0].slug,'restart-after-break');
 assert.equal(recommendStartingPoint({...fixture,barrier:'time',experience:'some'}).answers[0].slug,'two-days-a-week');
 const fatLoss=recommendStartingPoint({...fixture,goal:'fat-loss',experience:'some'});
 assert.equal(fatLoss.answers[0].slug,'strength-and-cardio');
 assert.match(fatLoss.limits,/does not yet provide/);
 const outdoors=recommendStartingPoint({...fixture,place:'outdoors'});
 assert.match(outdoors.action,/walking route/);
 assert.equal(new Set(novice.answers.map(item=>item.slug)).size,novice.answers.length);
});
test('does not recommend withdrawn source content or unsupported audiences',()=>{
 assert.equal(recommendStartingPoint({...fixture,audience:'outside'}).status,'unsupported');
 assert.equal(recommendStartingPoint({...fixture,audience:'unknown'}).status,'incomplete');
 assert.equal(recommendStartingPoint(fixture,{sources:firstSources.map(s=>({...s,withdrawn_at:'2026-09-07'}))}).status,'unsupported');
});
test('habit result prioritises a small action rather than a nonexistent movement demonstration',()=>{
 const result=recommendStartingPoint({...fixture,barrier:'consistency',time:'variable',anchor:'home'});
 assert.equal(result.status,'ready');
 assert.equal(result.answers[0].slug,'staying-consistent');
 assert.match(result.action,/put on your walking shoes/);
 assert.doesNotMatch(result.action,/demonstration/);
 assert.match(result.anchor,/after arriving home/);
});
