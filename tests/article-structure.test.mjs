import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {knowledgeNodes} from '../lib/editorial-content.mjs';
import {sampleArticleGuides} from '../lib/sample-article-guides.mjs';

test('every complete answer can enter the practical article structure',()=>{
 for(const item of knowledgeNodes){
  assert.ok(item.quick?.trim(),`${item.slug} needs a direct answer`);
  assert.ok(item.description?.trim(),`${item.slug} needs a practical introduction`);
  assert.ok(item.steps?.length>=3,`${item.slug} needs ordered actions`);
  assert.ok(item.example?.trim(),`${item.slug} needs a worked example`);
  assert.ok(item.sections?.length>=2,`${item.slug} needs a deeper explanation`);
  assert.ok(item.pitfall?.trim(),`${item.slug} needs a common mistake`);
  assert.ok(item.next?.trim(),`${item.slug} needs a reviewable next step`);
 }
});

test('enhanced depth is preserved while every other answer uses the standard structure',async()=>{
 const component=await readFile(new URL('../components/knowledge.jsx',import.meta.url),'utf8');
 const answerPage=component.slice(component.indexOf('export function AnswerPage'),component.indexOf('export function SourceLibrary'));
 assert.match(component,/function StandardPracticalAnswer/);
 assert.match(answerPage,/practicalGuide\?<PracticalAnswerGuide guide=\{practicalGuide\}\/>:<StandardPracticalAnswer item=\{item\}\/>/);
 assert.deepEqual(Object.keys(sampleArticleGuides),['getting-started','short-workouts','staying-consistent','two-days-a-week','realistic-fat-loss','home-equipment','busy-week','progress-gradually']);

 const positions=['<StandardPracticalAnswer','id="details"','id="common-mistake"','<KnowledgeActionCard','<ArticleAiFollowup','<ArticleSourceRegister'].map(token=>answerPage.indexOf(token));
 assert.ok(positions.every(position=>position>=0),'article structure is missing a required section');
 assert.deepEqual([...positions].sort((a,b)=>a-b),positions,'answer, explanation, follow-up and evidence are in the wrong order');
});

test('article navigation names the task instead of exposing editorial jargon',async()=>{
 const component=await readFile(new URL('../components/knowledge.jsx',import.meta.url),'utf8');
 for(const label of ['Start with the steps','See it in practice','Understand why','Avoid a mistake','Ask a follow-up','Check the evidence']){
  assert.match(component,new RegExp(label));
 }
 assert.match(component,/The useful answer comes first/);
});
