import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const library=read('../components/knowledge-workspace.jsx');
const commerce=read('../components/pdf-commerce.jsx');
const account=read('../components/account-workspace.jsx');
const member=read('../components/member-app.jsx');
const privacy=read('../components/analytics-consent.jsx');

test('My Library combines saved Knowledge, saved AI answers and purchased Kits',()=>{
 assert.match(library,/MY LIBRARY/);
 assert.match(library,/savedAnswers=data\.saved_actions/);
 assert.match(library,/Saved AI answers/);
 assert.match(library,/api\/actions\/delete/);
 assert.match(library,/Explore Knowledge/);
 assert.match(library,/Browse Digital Shop/);
 assert.match(library,/Continue where you left off/);
 assert.match(library,/\['continue','Continue'\],\['saved','Saved'\],\['paths','Paths'\]/);
 assert.match(library,/RELATED NEXT READS/);
 assert.match(library,/slice\(0,3\)/);
 assert.match(commerce,/order\.status==='pending'&&<button[^>]*>[\s\S]*?Check payment status/);
 assert.match(commerce,/library-order-details/);
 assert.match(member,/libraryTab==='saved'/);
 assert.match(member,/libraryTab==='kits'/);
 assert.match(member,/PdfCommerce downloads embedded/);
 assert.doesNotMatch(member,/Saved to My plan/);
});

test('Account keeps Membership, confirmed Context and privacy controls in one workspace',()=>{
 for(const tab of ['membership','context','privacy'])assert.match(member,new RegExp(`AccountWorkspace tab="${tab}"`));
 assert.match(account,/YOUR MEMBERSHIP/);
 assert.match(account,/WHAT FITROOTED CAN USE/);
 assert.match(account,/Download my data/);
 assert.match(account,/fitrooted:privacy-choices/);
 assert.match(account,/Delete account and data/);
 assert.match(privacy,/addEventListener\('fitrooted:privacy-choices'/);
 assert.match(privacy,/removeEventListener\('fitrooted:privacy-choices'/);
});
