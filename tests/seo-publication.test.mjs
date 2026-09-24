import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledgeNodes,sources} from '../lib/editorial-content.mjs';
import {projectKnowledge} from '../lib/knowledge-access.mjs';
import {isIndexablePublicPage,indexablePublicUrls} from '../lib/seo-publication.mjs';
import {pageMetadata} from '../lib/page-metadata.mjs';

const guest=projectKnowledge({knowledgeNodes,sources},{status:'guest'});

test('only complete public answers enter the public search surface',()=>{
 assert.equal(isIndexablePublicPage('/answers/getting-started',guest),true);
 assert.equal(isIndexablePublicPage('/answers/two-days-a-week',guest),false);
 assert.equal(isIndexablePublicPage('/answers/realistic-fat-loss',guest),false);
 const withdrawn={...guest,knowledgeNodes:guest.knowledgeNodes.filter(node=>node.slug!=='getting-started')};
 assert.equal(isIndexablePublicPage('/answers/getting-started',withdrawn),false);
 assert.equal(isIndexablePublicPage('/answers/unpublished-article',guest),false);
});

test('current recipes, solar terms and courses are indexable; old and transactional routes are not',()=>{
 for(const path of ['/','/knowledge','/knowledge/chinese-wellness/recipes/tomato-egg','/knowledge/chinese-wellness/solar-terms/lichun','/knowledge/chinese-wellness/movement'])assert.equal(isIndexablePublicPage(path,guest),true,path);
 for(const path of ['/pricing','/guides','/search','/app','/account','/sources/fogg-anchor','/knowledge/chinese-wellness/recipes/breakfast-oats-egg-spinach-carrot'])assert.equal(isIndexablePublicPage(path,guest),false,path);
});

test('sitemap is canonical, unique and aligned with page metadata',()=>{
 const entries=indexablePublicUrls(guest);
 const urls=entries.map(entry=>entry.url);
 assert.equal(urls.length,new Set(urls).size);
 assert.ok(urls.length>=100);
 for(const entry of entries){
  assert.match(entry.url,/^https:\/\/fitrooted\.com(?:\/|$)/);
  const path=new URL(entry.url).pathname;
  const metadata=pageMetadata(path,guest);
  assert.equal(metadata.robots.index,true,path);
  assert.equal(metadata.alternates.canonical,entry.url,path);
  if(path!=='/')assert.ok(metadata.description.length>=50,path);
 }
 assert.equal(pageMetadata('/answers/two-days-a-week',guest).robots.index,false);
});
