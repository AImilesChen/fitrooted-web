import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMemberOverview} from '../lib/member-overview.mjs';

const base=()=>({plans:[],logs:[],chats:[],saved_knowledge:[],purchased_products:[],knowledge_plan_items:[],saved_actions:[],planning_templates:[],knowledge_system:{recent:[],paths:[]}});
const options={now:new Date('2026-09-25T12:00:00.000Z'),timeZone:'UTC'};

test('a new account receives useful starting choices instead of zero-state statistics',()=>{
 const result=buildMemberOverview(base(),options);
 assert.equal(result.isNew,true);
 assert.equal(result.nextStep.kind,'start');
 assert.equal(result.nextStep.href,'/start');
});

test('an unfinished real reading takes priority over a current plan and keeps its published route',()=>{
 const data=base();
 data.knowledge_system.recent=[{slug:'strength-and-cardio',title:'How should I combine strength training and cardio?',viewed_at:'2026-09-24T10:00:00.000Z',progress:{status:'in_progress'}}];
 data.plans=[{id:'plan-2',template_id:'home',days:['Tue','Fri'],minutes:30}];
 const result=buildMemberOverview(data,options);
 assert.equal(result.isNew,false);
 assert.equal(result.nextStep.kind,'reading');
 assert.equal(result.nextStep.href,'/answers/strength-and-cardio');
 assert.match(result.nextStep.title,/strength training and cardio/i);
});

test('a current plan describes only saved availability and never invents an activity',()=>{
 const data=base();
 data.plans=[{id:'plan-2',template_id:'home',days:['Tue','Fri'],minutes:30}];
 data.planning_templates=[{id:'home',name:'Home routine'}];
 const result=buildMemberOverview(data,options);
 assert.equal(result.nextStep.kind,'plan');
 assert.equal(result.nextStep.href,'/app/progress?tab=plan');
 assert.equal(result.nextStep.detail,'Home routine · 2 available days · 30 minutes.');
 assert.doesNotMatch(result.nextStep.detail,/completed|strength session/i);
});

test('a recorded Friday becomes reviewable only from actual current-week records',()=>{
 const data=base();data.logs=[{id:'log-1',date:'2026-09-22',activity:'walk',minutes:20}];
 const result=buildMemberOverview(data,options);
 assert.equal(result.nextStep.kind,'review');
 assert.equal(result.week.recorded,1);
 assert.equal(result.week.canReview,true);
 assert.equal(result.nextStep.href,'/app/progress?tab=reviews');
});

test('conversation, Kit and saved Knowledge continuations use real account records in order',()=>{
 const data=base();
 data.chats=[{id:'chat',question:'How can I arrange two available days?',created_at:'2026-09-24T10:00:00.000Z'}];
 data.purchased_products=[{id:'kit',title:'Fat Loss Starter Kit'}];
 data.saved_knowledge=[{id:'saved',content_status:'available',updated_at:'2026-09-23T10:00:00.000Z',snapshot:{title:'Balanced meals'}}];
 const result=buildMemberOverview(data,options);
 assert.equal(result.nextStep.kind,'conversation');
 assert.equal(result.nextStep.href,'/ai');
 assert.equal(result.continuation.kind,'kit');
 assert.equal(result.continuation.href,'/app/library?tab=kits');
});
