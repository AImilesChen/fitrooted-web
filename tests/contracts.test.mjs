import {test} from 'node:test';import assert from 'node:assert/strict';import {safeNext,isPrivate,searchAnswers,routeMap} from '../lib/routes.mjs';
test('return routes cannot redirect outside the account',()=>{for(const p of ['https://evil.test','//evil.test','/pricing','/app/../../evil'])assert.equal(safeNext(p),'/app');assert.equal(safeNext('/account/billing'),'/account/billing')});
test('private route boundary excludes lookalike names',()=>{assert.equal(isPrivate('/app/chat'),true);assert.equal(isPrivate('/application'),false)});
test('draft specimens never enter published search',()=>assert.deepEqual(searchAnswers('start'),[]));
test('unknown routes remain unknown',()=>assert.equal(routeMap.has('/answers/invented'),false));
