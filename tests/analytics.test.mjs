import test from 'node:test';
import assert from 'node:assert/strict';
import {eligible,readConsent,startAnalytics,stopAnalytics,GA_ID,CONSENT_AGE} from '../lib/analytics.mjs';
const loc=(pathname='/',search='',hash='')=>({hostname:'fitrooted.com',pathname,search,hash});
function browser(location=loc()) { const scripts=[];return {win:{location},doc:{cookie:'_ga=test; session=keep',createElement:()=>({dataset:{}}),head:{appendChild:s=>scripts.push(s)}},scripts}; }
test('health, private, unknown, query and fragment URLs never qualify',()=>{
  for(const p of ['/app','/app/chat','/account/billing','/admin','/login','/answers/everyday-meals','/knowledge','/search','/preview','/unknown'])assert.equal(eligible(loc(p)),false);
  assert.equal(eligible(loc('/answers/strength-and-cardio')),true);
  assert.equal(eligible(loc('/','?email=private@example.com')),false);
  assert.equal(eligible(loc('/','','#health')),false);
  assert.equal(eligible({...loc(),hostname:'localhost'}),false);
});
test('no scripts or events before consent; allow creates one sanitized pageview',()=>{
  const {win,doc,scripts}=browser();
  assert.equal(startAnalytics(win,doc,false),false);assert.equal(scripts.length,0);assert.equal(win.dataLayer,undefined);
  assert.equal(startAnalytics(win,doc,true),true);assert.equal(startAnalytics(win,doc,true),false);
  assert.equal(scripts.length,2); assert.equal(scripts[1].src,"https://plausible.shipsolo.io/js/script.js"); assert.equal(scripts[1].dataset.domain,"fitrooted.com");
  const events=win.dataLayer.map(x=>Array.from(x));
  assert.equal(events[0][0],'consent');assert.equal(events[0][2].ad_storage,'denied');
  assert.equal(events.filter(x=>x[0]==='event').length,1);assert.equal(events.at(-1)[2].page_referrer,'');
});
test('consent cannot enable tracking on a private page and withdrawal disables GA',()=>{
  const {win,doc,scripts}=browser(loc('/app/chat'));
  assert.equal(startAnalytics(win,doc,true),false);assert.equal(scripts.length,0);
  stopAnalytics(win,doc);assert.equal(win[`ga-disable-${GA_ID}`],true);
});
test('invalid, stale and future consent requires a new choice',()=>{
  const now=Date.now();const read=(value)=>readConsent({getItem:()=>JSON.stringify(value)},now);
  assert.equal(read({version:2,allowed:true,at:now}),true);
  assert.equal(read({version:2,allowed:false,at:now}),false);
  for(const at of [now-CONSENT_AGE,now+1])assert.equal(read({version:2,allowed:true,at}),null);
  assert.equal(read({version:2,allowed:'yes',at:now}),null);
  assert.equal(read({version:1,allowed:true,at:now}),null);
});
