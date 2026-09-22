import test from 'node:test';
import assert from 'node:assert/strict';
import {requiredNavigationRoutes,siteNavigation} from '../lib/site-navigation.mjs';

test('global navigation exposes every required discovery and account destination',()=>{
 const links=siteNavigation.flatMap(section=>section.href?[section.href]:[section.featured.href,...section.items.map(item=>item.href)]);
 for(const route of requiredNavigationRoutes)assert.ok(links.includes(route),`missing navigation entry for ${route}`);
 assert.equal(new Set(siteNavigation.map(section=>section.id)).size,siteNavigation.length);
 for(const section of siteNavigation){assert.ok(section.label);if(section.href)continue;assert.ok(section.featured.description);for(const item of section.items)assert.ok(item.description);}
});

test('Pricing is a direct primary link while account billing stays in My FitRooted',()=>{
 const pricing=siteNavigation.find(section=>section.id==='pricing');
 assert.equal(pricing.label,'Pricing');assert.equal(pricing.href,'/pricing');assert.equal(pricing.featured,undefined);assert.equal(pricing.items,undefined);assert.equal(pricing.match('/pricing'),true);
});

test('wellness dropdown keeps recipes, planning, movement, routines and seasons together',()=>{
 const wellness=siteNavigation.find(section=>section.id==='wellness'),paths=wellness.items.map(item=>item.href);
 for(const leaf of ['movement','routines','recipes','meals','seasons'])assert.ok(paths.some(path=>path.endsWith('/'+leaf)));
 assert.equal(wellness.match('/knowledge/chinese-wellness/recipes'),true);
 assert.equal(siteNavigation.find(section=>section.id==='knowledge').match('/knowledge/chinese-wellness/recipes'),false);
});
