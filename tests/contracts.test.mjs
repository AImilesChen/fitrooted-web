import {test} from 'node:test';import assert from 'node:assert/strict';import {safeNext,isPrivate,searchAnswers,routeMap} from '../lib/routes.mjs';
test('return routes cannot redirect outside the account',()=>{for(const p of ['https://evil.test','//evil.test','/pricing','/app/../../evil'])assert.equal(safeNext(p),'/app');assert.equal(safeNext('/account/billing'),'/account/billing')});
test('private route boundary excludes lookalike names',()=>{assert.equal(isPrivate('/app/chat'),true);assert.equal(isPrivate('/application'),false)});
test('search includes published answers but not old draft specimens',()=>{assert.ok(searchAnswers('start').some(a=>a.slug==='getting-started'));for(const a of searchAnswers(''))assert.ok(!['understanding-progress','everyday-meals','wellness-context'].includes(a.slug));});
test('unknown routes remain unknown',()=>assert.equal(routeMap.has('/answers/invented'),false));
test('consolidated member routes are registered and private',()=>{for(const p of ['/app','/app/progress','/app/library','/app/feedback','/app/account']){assert.equal(routeMap.has(p),true);assert.equal(isPrivate(p),true);}});
