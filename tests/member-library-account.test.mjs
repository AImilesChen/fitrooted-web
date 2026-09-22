import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const library=read('../components/knowledge-workspace.jsx');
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
