import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {revisedKnowledgeSlugs} from '../lib/knowledge-content-revisions.mjs';
import {publicationIssues} from '../lib/content-gate.mjs';
import {validateEditorialArticle} from '../lib/editorial-store.mjs';

test('all remaining Knowledge answers are substantial, sourced and publishable',()=>{
 assert.equal(knowledgeNodes.length,31);
 assert.equal(revisedKnowledgeSlugs.length,28);
 const bySlug=new Map(knowledgeNodes.map(article=>[article.slug,article]));
 assert.equal(bySlug.size,31);
 for(const slug of revisedKnowledgeSlugs){
  const article=bySlug.get(slug);
  assert.ok(article,`missing revised answer: ${slug}`);
  const body=[article.quick,...article.sections.map(section=>section.text),article.example].join(' ');
  assert.ok(body.split(/\s+/).length>=200,`${slug} still lacks a usable explanation`);
  assert.ok(article.sections.length>=3,`${slug} needs separate explanation and application`);
  assert.equal(new Set(article.sections.map(section=>section.id)).size,article.sections.length,`${slug} repeats a section ID`);
  assert.deepEqual(publicationIssues(article,sources,new Date('2026-09-24')),[],`${slug} failed publication checks`);
  assert.doesNotThrow(()=>validateEditorialArticle(article,slug,sources),`${slug} cannot enter the editorial workflow`);
 }
 assert.match(bySlug.get('wellness-meal-prep').quick,/seven days of food/i);
 assert.ok(bySlug.get('wellness-soups-rice').sections.some(section=>section.claims.includes('wellness-soups-rice-storage')));
 assert.equal(sources.find(source=>source.id==='wellness-rice').url,'https://www.gov.uk/government/publications/student-guide-to-food-safety-and-hygiene/student-guide-to-food-safety-and-hygiene');
});
