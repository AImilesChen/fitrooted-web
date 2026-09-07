import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicationIssues,publicSearch,publicSource} from '../lib/content-gate.mjs';
const now=new Date('2026-09-07T12:00:00Z');
const source={id:'test-only',type:'book',title:'Test fixture',author:'Fixture',edition:'1',rights_status:'approved',usage_scope:['public_explanation'],proof_ref:'PRIVATE'};
const node={id:'test',slug:'test',title:'Test answer',description:'Test description',author:'Fixture',reviewer:'Fixture',reviewed_at:'2026-09-01',published_at:'2026-09-02',status:'published',content_rights_status:'approved',claims:[{source_id:'test-only',evidence_status:'verified',location:'Chapter 1',support_note:'Test only',claim_type:'modern_evidence'}]};
test('withdrawn or expired sources remove answers from search',()=>{
  assert.equal(publicSearch([node],[source],'answer',now).length,1);
  for(const change of [{withdrawn_at:'2026-09-03'},{expiry:'2026-09-06'},{rights_status:'pending'}])assert.deepEqual(publicSearch([node],[{...source,...change}],'',now),[]);
});
test('draft, future dates, missing books and unverified claims fail publication',()=>{
  for(const change of [{status:'draft'},{published_at:'2027-01-01'},{claims:[]},{content_rights_status:'pending'},{reviewer:''}])assert.ok(publicationIssues({...node,...change},[source],now).length);
  assert.ok(publicationIssues(node,[{...source,type:'web'}],now).includes('NO_VERIFIED_BOOK_SOURCE'));
});
test('public serialization excludes internal proof and review fields',()=>{
  assert.equal('proof_ref' in publicSource(source),false);
  assert.equal('claims' in publicSearch([node],[source],'',now)[0],false);
});
