import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {projectKnowledge} from '../lib/knowledge-access.mjs';
import {coachAudience,coachContext,coachSearch} from '../lib/knowledge-coach.mjs';

const editorial={knowledgeNodes,sources};

test('Knowledge Coach searches checked Knowledge before AI and preserves the viewer projection',()=>{
 const guest=projectKnowledge(editorial,{status:'guest'}),member=projectKnowledge(editorial,{status:'member',plan:'standard'});
 const guestResult=coachSearch(guest.knowledgeNodes,guest.sources,'two workout days')[0];
 const memberResult=coachSearch(member.knowledgeNodes,member.sources,'two workout days')[0];
 assert.equal(guestResult.slug,'two-days-a-week');
 assert.equal(guestResult.access_state,'locked');
 assert.equal(guestResult.sections,undefined);
 assert.equal(memberResult.slug,'two-days-a-week');
 assert.equal(memberResult.access_state,'full');
 assert.ok(memberResult.sections.length>0);
 assert.deepEqual(coachSearch(guest.knowledgeNodes,guest.sources,'unrelated quantum request'),[]);
});

test('Coach audience distinguishes guest, setup, trial and active membership',()=>{
 assert.equal(coachAudience(null,{google:true}),'guest');
 assert.equal(coachAudience(null,{google:false}),'guest-unavailable');
 assert.equal(coachAudience({onboarded:false},{}),'setup');
 assert.equal(coachAudience({onboarded:true,entitlement:{active:false}},{}),'trial');
 assert.equal(coachAudience({onboarded:true,entitlement:{active:true}},{}),'member');
});

test('visible Coach context contains only confirmed general preferences and projected sources',()=>{
 const guest=projectKnowledge(editorial,{status:'guest'}),article=guest.knowledgeNodes.find(item=>item.slug==='strength-and-cardio');
 const context=coachContext({profile:{minutes:20,equipment:'home-some',experience:'beginner'}},article,guest.sources);
 assert.deepEqual(context.facts,['20 minutes available','Equipment: home some','Experience: beginner']);
 assert.equal(context.article.slug,'strength-and-cardio');
 assert.equal(context.sources.length,1);
 assert.equal(JSON.stringify(context).includes('sections'),false);
});
