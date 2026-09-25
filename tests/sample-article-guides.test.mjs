import test from 'node:test';
import assert from 'node:assert/strict';
import {stat,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {knowledgeNodes} from '../lib/editorial-content.mjs';
import {enhancedArticleGuides} from '../lib/enhanced-article-guides.mjs';

const expectedSlugs=['getting-started','short-workouts','staying-consistent','two-days-a-week','realistic-fat-loss','home-equipment','busy-week','progress-gradually','restart-after-break','strength-and-cardio','balanced-meals','stretching-role','beginner-tai-chi','qigong-basics','wellness-in-routine','wellness-class-check','wellness-evening-routine','wellness-meal-building','wellness-soups-rice','wellness-meal-prep','walking-start','measure-effort','exercise-buddy','track-without-weight','food-labels','choose-enjoyable-exercise','warm-up-cool-down','desk-movement-breaks','wellness-baduanjin','wellness-short-break','wellness-desk-prompts'];
const projectRoot=fileURLToPath(new URL('../',import.meta.url));

test('enhanced answers contain a complete practical guide',async()=>{
 assert.deepEqual(Object.keys(enhancedArticleGuides),expectedSlugs);
 const articles=new Map(knowledgeNodes.map(article=>[article.slug,article]));

 for(const slug of expectedSlugs){
  const article=articles.get(slug);
  const guide=enhancedArticleGuides[slug];
  assert.ok(article,`missing published answer: ${slug}`);
  assert.ok(article.quick.length>=140,`${slug} needs a direct answer before the detail`);
  assert.ok(article.reading_minutes>=7,`${slug} should set an honest reading time`);
  assert.ok(article.sections.length>=3,`${slug} needs explanatory depth`);
  assert.ok(article.steps.length>=4,`${slug} needs an actionable sequence`);
  assert.ok(article.example.length>=150,`${slug} needs a worked example`);
  assert.ok(guide.today.steps.length>=4,`${slug} needs a start-today checklist`);
  assert.equal(guide.options.length,3,`${slug} needs three usable versions`);
  assert.equal(guide.outcomes.length,3,`${slug} needs realistic outcomes`);
  assert.ok(guide.adjustments.length>=4,`${slug} needs troubleshooting`);
  assert.ok(guide.done.items.length>=3,`${slug} needs completion criteria`);
  for(const option of guide.options){
   assert.ok(option.label&&option.title&&option.detail,`${slug} has an incomplete option`);
  }
  if(guide.caseImage){
   const image=await stat(projectRoot+'public/'+guide.caseImage.slice(1));
   assert.ok(image.size>50_000,`${slug} case illustration is missing or unexpectedly small`);
  }
  if(guide.anchor?.href?.startsWith('/answers/')){
   const target=guide.anchor.href.slice('/answers/'.length);
   assert.ok(articles.has(target),`${slug} links to a missing answer: ${target}`);
  }
 }
});

test('enhanced answers lead with guidance and keep evidence available later',async()=>{
 const component=await readFile(new URL('../components/knowledge.jsx',import.meta.url),'utf8');
 assert.match(component,/function PracticalAnswerGuide/);
 assert.match(component,/id="next-steps"/);
 assert.match(component,/id="example"/);
 assert.match(component,/unoptimized/);
 assert.ok(component.lastIndexOf('{practicalGuide?<PracticalAnswerGuide')<component.lastIndexOf('<ArticleSourceRegister'),'practical answer should appear before the source register');

 for(const slug of expectedSlugs){
  const article=knowledgeNodes.find(item=>item.slug===slug);
  const primaryCopy=[article.quick,...article.steps,article.example].join(' ');
  assert.doesNotMatch(primaryCopy,/read the NHS|open (?:the )?original source/i,`${slug} still sends the reader away instead of answering`);
 }
});
