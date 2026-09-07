import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkWriteOrigin,readBoundedJson} from '../lib/request-guards.mjs';
const req=(body,headers={})=>new Request('https://fitrooted.com/api/auth/google',{method:'POST',body,headers:{'content-type':'application/json',origin:'https://fitrooted.com',...headers}});
test('browser writes reject missing or foreign origins',()=>{
  checkWriteOrigin(req('{}'));
  for(const origin of ['', 'https://evil.test'])assert.throws(()=>checkWriteOrigin(req('{}',{origin})),{code:'ORIGIN_REJECTED'});
  assert.throws(()=>checkWriteOrigin(req('{}',{'sec-fetch-site':'cross-site'})),{code:'ORIGIN_REJECTED'});
});
test('JSON reader validates shape and content type',async()=>{
  assert.deepEqual(await readBoundedJson(req('{"next":"/app"}')),{next:'/app'});
  for(const body of ['null','[]','{bad'])await assert.rejects(readBoundedJson(req(body)),{code:'INVALID_JSON'});
  await assert.rejects(readBoundedJson(req('{}',{'content-type':'text/plain'})),{code:'UNSUPPORTED_MEDIA_TYPE'});
});
test('body limit measures actual UTF-8 bytes even with false declared length',async()=>{
  await assert.rejects(readBoundedJson(req('{"a":"你好你好"}',{'content-length':'1'}),16),{code:'PAYLOAD_TOO_LARGE'});
  await assert.rejects(readBoundedJson(req('{}',{'content-length':'20000'})),{code:'PAYLOAD_TOO_LARGE'});
});
