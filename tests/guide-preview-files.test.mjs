import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {publicProducts} from '../lib/commerce-catalog.mjs';
import {extraPreviewItems,featuredPreviewFileIds,previewFileIds} from '../lib/guide-preview-files.mjs';

const kits=publicProducts().filter(product=>product.amountCents>0);
const editionRoles=new Set(['complete_edition','print_pack','spreadsheet']);

test('every core deliverable PDF has its own named preview; editions are not counted again',()=>{
 for(const kit of kits){
  const fileIds=new Set(kit.files.map(file=>file.id));
  const previewIds=[...Object.values(previewFileIds[kit.id]),...extraPreviewItems[kit.id].map(item=>item.fileId)];
  for(const id of previewIds)assert.ok(fileIds.has(id),`${kit.id}: unknown preview file ${id}`);
  for(const file of kit.files.filter(file=>file.format==='PDF'&&!editionRoles.has(file.role))){
   assert.ok(previewIds.includes(file.id),`${kit.id}: missing preview for ${file.title}`);
  }
  for(const id of featuredPreviewFileIds[kit.id])assert.ok(previewIds.includes(id),`${kit.id}: featured file lacks preview ${id}`);
 }
});

test('new per-file sample images exist and their page labels fit the delivered PDF',()=>{
 for(const kit of kits){
  for(const item of extraPreviewItems[kit.id]){
   const file=kit.files.find(file=>file.id===item.fileId);
   assert.equal(file?.format,'PDF');
   const page=Number(item.pages.match(/\d+/)?.[0]);
   assert.ok(page>=1&&page<=file.pages,`${kit.id}: bad page label for ${item.fileId}`);
   assert.ok(existsSync(join('public',item.image.slice(1))),`${kit.id}: missing ${item.image}`);
  }
 }
});
