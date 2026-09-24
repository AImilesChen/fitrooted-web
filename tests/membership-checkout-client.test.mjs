import test from 'node:test';
import assert from 'node:assert/strict';
import {membershipReturnPath,prepareMembershipCheckout} from '../lib/membership-checkout-client.mjs';

test('pricing opens the selected plan in verified Stripe Test checkout without an account-page detour',async()=>{
 const calls=[];
 const result=await prepareMembershipCheckout('plus',{requestId:'00000000-0000-4000-8000-000000000001',fetcher:async(path,options)=>{
  calls.push({path,options});
  if(path==='/api/member')return Response.json({onboarded:true,csrf:'csrf-123',payments:true,payment_test:true,entitlement:{active:false}});
  return Response.json({url:'https://checkout.stripe.com/c/pay/test-session',test_mode:true});
 }});
 assert.deepEqual(result,{type:'checkout',url:'https://checkout.stripe.com/c/pay/test-session'});
 assert.deepEqual(calls.map(call=>call.path),['/api/member','/api/checkout']);
 assert.equal(calls[1].options.headers['X-CSRF-Token'],'csrf-123');
 assert.deepEqual(JSON.parse(calls[1].options.body),{request_id:'00000000-0000-4000-8000-000000000001',plan:'plus'});
});

test('guest and unfinished account retain the selected plan through sign-in or setup',async()=>{
 assert.deepEqual(await prepareMembershipCheckout('standard',{fetcher:async()=>new Response(null,{status:401})}),{type:'login',path:'/login?next=%2Fpricing%3Fplan%3Dstandard'});
 assert.deepEqual(await prepareMembershipCheckout('plus',{fetcher:async()=>Response.json({onboarded:false})}),{type:'setup',path:'/app'});
 assert.equal(membershipReturnPath('free'),null);
});

test('existing subscription and invalid checkout links never open a new payment',async()=>{
 const member={onboarded:true,csrf:'csrf-123',payments:true,payment_test:true,entitlement:{active:true}};
 assert.deepEqual(await prepareMembershipCheckout('standard',{fetcher:async()=>Response.json(member)}),{type:'existing',path:'/app/account?tab=membership'});
 await assert.rejects(prepareMembershipCheckout('standard',{fetcher:async path=>Response.json(path==='/api/member'?{...member,entitlement:{active:false}}:{url:'https://evil.example/pay',test_mode:true})}),/could not be verified/);
 await assert.rejects(prepareMembershipCheckout('standard',{fetcher:async path=>Response.json(path==='/api/member'?{...member,entitlement:{active:false}}:{url:'https://checkout.stripe.com/c/pay/live',test_mode:false})}),/could not be verified/);
});
