import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalMemberRoute,memberDestinations} from '../lib/member-routes.mjs';

test('member navigation exposes the consolidated destinations in order',()=>{
 assert.deepEqual(memberDestinations,[
  ['/app','Overview'],
  ['/app/progress','My Progress'],
  ['/app/library','My Library'],
  ['/app/feedback','Feedback'],
  ['/app/account','Account'],
 ]);
});

test('legacy member pages redirect to their matching consolidated section',()=>{
 const expected=new Map([
  ['/app/plan','/app/progress?tab=plan'],
  ['/app/logs','/app/progress?tab=activity'],
  ['/app/reviews','/app/progress?tab=reviews'],
  ['/app/knowledge','/app/library?tab=saved'],
  ['/app/profile','/app/account?tab=context'],
  ['/account/downloads','/app/library?tab=kits'],
  ['/account/billing','/app/account?tab=membership'],
  ['/account/settings','/app/account?tab=privacy'],
 ]);
 for(const [source,target] of expected)assert.equal(canonicalMemberRoute(source),target);
 assert.equal(canonicalMemberRoute('/app/chat'),null);
});

test('download redirects retain only valid checkout return context',()=>{
 assert.equal(
  canonicalMemberRoute('/account/downloads',{checkout:'returned',product:'fat-loss-starter-kit'}),
  '/app/library?tab=kits&checkout=returned&product=fat-loss-starter-kit',
 );
 assert.equal(
  canonicalMemberRoute('/account/downloads',{checkout:'unsafe',product:'../../account'}),
  '/app/library?tab=kits',
 );
});
