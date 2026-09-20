import test from 'node:test';
import assert from 'node:assert/strict';
import {loginReturnPath} from '../lib/login-return.mjs';
test('all member menu destinations survive login while external redirects are rejected',()=>{for(const p of ['/app','/app/plan','/app/logs','/app/reviews','/account/downloads','/account/billing','/account/settings'])assert.equal(loginReturnPath(p),p);for(const p of ['https://evil.example','//evil.example','/admin/orders','/app?next=https://evil.example',null])assert.equal(loginReturnPath(p),null);});
test('article AI drafts return to the same checked answer without accepting arbitrary query redirects',()=>{
 assert.equal(loginReturnPath('/answers/strength-and-cardio?ask=1&article=strength-and-cardio'),'/answers/strength-and-cardio?ask=1&article=strength-and-cardio');
 for(const value of ['/answers/strength-and-cardio','/answers/strength-and-cardio?ask=1&article=other','/answers/strength-and-cardio?ask=1&article=strength-and-cardio&next=https://evil.example','//evil.example/answers/strength-and-cardio?ask=1&article=strength-and-cardio'])assert.equal(loginReturnPath(value),null);
});
