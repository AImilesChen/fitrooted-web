import test from 'node:test';
import assert from 'node:assert/strict';
import {loginReturnPath} from '../lib/login-return.mjs';
test('all member menu destinations survive login while external redirects are rejected',()=>{for(const p of ['/app','/app/progress','/app/library','/app/account','/app/plan','/app/logs','/app/reviews','/account/downloads','/account/billing','/account/settings','/guides/fat-loss-starter-kit'])assert.equal(loginReturnPath(p),p);for(const p of ['https://evil.example','//evil.example','/admin/orders','/app?next=https://evil.example',null])assert.equal(loginReturnPath(p),null);});
test('consolidated member tabs survive login with a strict query allowlist',()=>{
 for(const p of ['/app/progress?tab=plan','/app/progress?tab=activity','/app/progress?tab=reviews','/app/library?tab=saved','/app/library?tab=kits','/app/account?tab=membership','/app/account?tab=context','/app/account?tab=privacy'])assert.equal(loginReturnPath(p),p);
 for(const p of ['/app/progress?tab=unknown','/app/library?tab=kits&next=https://evil.example','/app/account?tab=privacy&admin=1'])assert.equal(loginReturnPath(p),null);
});
test('selected Stripe Test plan survives login without accepting an arbitrary redirect',()=>{
 for(const plan of ['standard','plus'])assert.equal(loginReturnPath(`/pricing?plan=${plan}`),`/pricing?plan=${plan}`);
 for(const value of ['/pricing?plan=free','/pricing?plan=standard&next=https://evil.example','//evil.example/pricing?plan=plus'])assert.equal(loginReturnPath(value),null);
});
test('article AI drafts return to the same checked answer without accepting arbitrary query redirects',()=>{
 assert.equal(loginReturnPath('/answers/strength-and-cardio'),'/answers/strength-and-cardio');
 assert.equal(loginReturnPath('/answers/strength-and-cardio?ask=1&article=strength-and-cardio'),'/answers/strength-and-cardio?ask=1&article=strength-and-cardio');
 for(const value of ['/answers/strength-and-cardio?ask=1&article=other','/answers/strength-and-cardio?ask=1&article=strength-and-cardio&next=https://evil.example','//evil.example/answers/strength-and-cardio?ask=1&article=strength-and-cardio'])assert.equal(loginReturnPath(value),null);
});
test('starting point AI returns to the restored result and rejects extra or mismatched parameters',()=>{
 assert.equal(loginReturnPath('/start?ask=1&article=short-workouts'),'/start?ask=1&article=short-workouts');
 for(const value of ['/start?ask=1','/start?ask=1&article=../../account','/start?ask=1&article=short-workouts&next=https://evil.example'])assert.equal(loginReturnPath(value),null);
});
