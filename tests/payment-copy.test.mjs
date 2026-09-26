import test from 'node:test';
import assert from 'node:assert/strict';
import {policyContent} from '../lib/policy-content.mjs';

const section=(path,title)=>policyContent[path].find(([heading])=>heading===title)?.[1];

test('public payment terms distinguish test access from a real charge',()=>{
 const testTerms=section('/terms','Current Stripe test checkout');
 assert.match(testTerms,/Stripe test mode/);
 assert.match(testTerms,/does not take real money/);
 assert.match(testTerms,/not.*paid Live-mode purchase/);
 assert.doesNotMatch(testTerms,/simulated checkout/);
});

test('refund policy explains test status and does not promise an automatic refund',()=>{
 assert.match(section('/refunds','Current payment status'),/no real charge to refund/);
 const requests=section('/refunds','Request help or a refund');
 assert.match(requests,/does not send a confirmation email/);
 assert.match(requests,/not a completed refund/);
 assert.match(requests,/or automatically cancel renewal/);
});

test('terms separate a Kit, recurring Membership and the free trial',()=>{
 assert.match(section('/terms','Trial and subscription'),/no card requirement or automatic conversion/);
 assert.match(section('/terms','Trial and subscription'),/renews monthly until cancelled/);
 assert.match(section('/terms','Digital Kits and intellectual property'),/one-time purchase/);
 assert.match(section('/terms','Digital Kits and intellectual property'),/does not include Membership or future Kits/);
});
