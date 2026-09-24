import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {commerceCatalog,flagshipKit,freeStarterPack,publicProducts} from '../lib/commerce-catalog.mjs';
import {handlePdfCommerce,syncCommerceEntitlement} from '../lib/pdf-commerce.mjs';

const migrations=new URL('../migrations/',import.meta.url);
const files=()=>readdirSync(migrations).filter(name=>name.endsWith('.sql')).sort();
const apply=(db,names)=>{for(const name of names)db.exec(readFileSync(new URL(name,migrations),'utf8'));};

test('catalog publishes only deliverable or previewable products and never exposes planned shells',()=>{
 assert.equal(commerceCatalog.length,8);
 assert.deepEqual(publicProducts().map(product=>product.id),['free-fat-loss-starter-pack','fat-loss-starter-kit','beginner-strength-kit','consistency-restart-kit','planning-progress-kit','24-solar-terms-kit']);
 assert.ok(publicProducts().every(product=>product.status!=='planned'));
 const bundle=commerceCatalog.find(product=>product.kind==='bundle');
 assert.equal(bundle.visibility,'hidden');
 assert.equal(bundle.includes.length,4);
});

test('three additional paid Kits have complete verified private assets and Stripe Test previews',()=>{
 const expected={
  'beginner-strength-kit':{files:12,pdfs:11,sections:4,spreadsheet:true},
  'consistency-restart-kit':{files:13,pdfs:12,sections:4,spreadsheet:true},
  'planning-progress-kit':{files:10,pdfs:9,sections:3,spreadsheet:true}
 };
 for(const [productId,shape] of Object.entries(expected)){
  const product=commerceCatalog.find(item=>item.id===productId);
  assert.equal(product.status,'content_ready');
  assert.equal(product.visibility,'preview');
  assert.equal(product.files.length,shape.files);
  assert.equal(product.files.filter(file=>file.format==='PDF').length,shape.pdfs);
  assert.equal(product.files.some(file=>file.format==='XLSX'),shape.spreadsheet);
  assert.equal(product.files.filter(file=>file.role==='complete_edition').length,1);
  assert.equal(product.files.filter(file=>file.role==='print_pack').length,1);
  assert.ok(product.files.find(file=>file.role==='complete_edition').pages>=56);
  assert.ok(product.files.find(file=>file.role==='print_pack').title.includes('US Letter'));
  assert.equal(product.sections.length,shape.sections);
  assert.ok(product.sections.every(section=>section.purpose&&section.knowledge.length&&section.sourceIds.length));
  assert.ok(product.sourceIds.length>=2);
  assert.equal(product.previews.length,shape.pdfs);
  const privateRoot=new URL(`../product-assets/private/${productId}/1.0/`,import.meta.url);
  for(const file of product.files){
   const bytes=readFileSync(new URL(file.filename,privateRoot));
   assert.equal(bytes.length,file.bytes,`${file.filename} byte count`);
   assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,`${file.filename} checksum`);
   assert.equal(file.deliveryStatus,'ready');
  }
  for(const preview of product.previews)assert.equal(existsSync(new URL('../public'+preview.image,import.meta.url)),true,preview.image);
  const manifest=JSON.parse(readFileSync(new URL('manifest.json',privateRoot),'utf8'));
  assert.equal(manifest.qualityStatus,'rendered_link_checked_and_formula_verified');
  assert.equal(manifest.visibility,'preview');
  assert.equal(manifest.publicDownload,false);
  assert.deepEqual(manifest.files.map(file=>file.filename).sort(),product.files.map(file=>file.filename).sort());
  const draft=readFileSync(new URL(`../content/products/${productId}-v1.md`,import.meta.url),'utf8');
  assert.match(draft,/content_status: refined_production_files_complete/);
  assert.match(draft,/sales_status: stripe_test_checkout_ready/);
 }
});

test('public catalog API exposes the free pack and five complete preview Kits without requiring an account',async()=>{
 const response=await handlePdfCommerce(new Request('https://fitrooted.com/api/commerce/catalog'),{}),body=await response.json();
 assert.equal(response.status,200);
 assert.deepEqual(body.products.map(product=>product.id),['free-fat-loss-starter-pack','fat-loss-starter-kit','beginner-strength-kit','consistency-restart-kit','planning-progress-kit','24-solar-terms-kit']);
 assert.equal(body.free_pack.sampleUrl,'/downloads/free-fat-loss-starter-pack-v1.pdf');
 assert.equal(body.products.some(product=>product.status==='planned'),false);
});

test('Fat Loss Starter Kit has six sourced sections and eight refined practical files',()=>{
 assert.equal(flagshipKit.status,'content_ready');
 assert.equal(flagshipKit.sections.length,6);
 assert.equal(flagshipKit.files.length,8);
 assert.deepEqual(Object.fromEntries(flagshipKit.files.filter(file=>file.format==='PDF').map(file=>[file.role,file.pages])),{start_here:6,guide:24,workbook:13,planner:4,tracker:17,reference_cards:3,knowledge_map:6});
 assert.deepEqual(flagshipKit.files.map(file=>file.role),['start_here','guide','workbook','planner','tracker','reference_cards','spreadsheet','knowledge_map']);
 assert.ok(flagshipKit.sections.every(section=>section.purpose&&section.knowledge.length&&section.sourceIds.length));
 assert.ok(flagshipKit.files.every(file=>file.deliveryStatus==='ready'));
 const privateRoot=new URL('../product-assets/private/fat-loss-starter-kit/1.0/',import.meta.url);
 for(const file of flagshipKit.files){
  const path=new URL(file.filename,privateRoot),bytes=readFileSync(path);
  assert.equal(bytes.length,file.bytes,`${file.filename} byte count`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,`${file.filename} checksum`);
  assert.equal(existsSync(new URL('../public/downloads/'+file.filename,import.meta.url)),false,`${file.filename} must not be public`);
 }
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',privateRoot),'utf8'));
 assert.equal(manifest.deliveryStatus,'ready_for_private_delivery_integration');
 assert.equal(manifest.publicDownload,false);
 assert.deepEqual(manifest.files.map(file=>file.filename).sort(),flagshipKit.files.map(file=>file.filename).sort());
 assert.equal(flagshipKit.tools.quickCards.length,6);
 assert.equal(flagshipKit.tools.spreadsheetTabs.length,6);
 assert.equal(flagshipKit.tools.knowledgeMap.flatMap(group=>group.questions).length,30);
 const draft=readFileSync(new URL('../content/products/fat-loss-starter-kit-v1.md',import.meta.url),'utf8');
 for(const heading of ['# Fat Loss Starter Kit','## 1. Understand fat loss','## 2. Strength foundations','## 3. Cardio and everyday activity','## 4. Everyday food structure','## 5. Common questions','## 6. Build your starting structure','# Starter Workbook','# Weekly Planner','# 12-Week Progress Tracker','# Quick Reference Cards','# Digital Tracker','# Knowledge Map','# Source register'])assert.match(draft,new RegExp(heading.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 assert.match(draft,/sales_ready: test_checkout_ready/);
 assert.match(draft,/review_required: live_payment_configuration_and_production_purchase_e2e/);
 assert.match(draft,/content_status: refined_production_files_complete/);
 assert.match(draft,/quality_status: user_centered_rebuilt_rendered_link_checked_and_formula_verified/);
});

test('free starter pack is a real eight-page public asset with a locked checksum',()=>{
 const path=new URL('../public'+freeStarterPack.sampleUrl,import.meta.url),bytes=readFileSync(path),file=freeStarterPack.files[0];
 assert.equal(bytes.subarray(0,4).toString(),'%PDF');
 assert.equal(bytes.length,file.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256);
 assert.match(bytes.toString('latin1'),/\/Count 8\b/);
 assert.equal(file.deliveryStatus,'ready');
});

test('catalog migration backfills the original paid guide without granting the new Kit',()=>{
 const db=new DatabaseSync(':memory:'),names=files(),catalogMigration=names.indexOf('0024_commerce_catalog.sql');
 apply(db,names.slice(0,catalogMigration));
 db.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run('alice','alice','alice@example.org','2026-01-01');
 db.prepare('INSERT INTO pdf_orders(id,user_id,sku,product_version,status,customer_id,amount_cents,currency,expires_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run('order-old','alice','starter-v1','1.0','paid','cus_old',900,'usd',1,'2026-09-07','2026-09-07');
 apply(db,names.slice(catalogMigration));
 const rights=db.prepare('SELECT product_id,product_version,status FROM commerce_entitlements WHERE user_id=?').all('alice').map(row=>({...row}));
 assert.deepEqual(rights,[{product_id:'fat-loss-strength-starter-guide',product_version:'1.0',status:'active'}]);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM commerce_entitlements WHERE product_id='fat-loss-starter-kit'").get().n,0);
 assert.equal(db.prepare('SELECT product_id FROM commerce_order_items WHERE order_id=?').get('order-old').product_id,'fat-loss-strength-starter-guide');
 const paidFiles=db.prepare("SELECT filename,delivery_status,public_download FROM commerce_product_files WHERE product_id='fat-loss-starter-kit' ORDER BY sort_order").all().map(row=>({...row}));
 assert.equal(paidFiles.length,8);
 assert.ok(paidFiles.every(file=>file.filename&&file.delivery_status==='ready'&&file.public_download===0));
 const additionalProducts=db.prepare("SELECT id,status,visibility FROM commerce_products WHERE id IN ('beginner-strength-kit','consistency-restart-kit','planning-progress-kit') ORDER BY id").all().map(row=>({...row}));
 assert.deepEqual(additionalProducts,[
  {id:'beginner-strength-kit',status:'content_ready',visibility:'preview'},
  {id:'consistency-restart-kit',status:'content_ready',visibility:'preview'},
  {id:'planning-progress-kit',status:'content_ready',visibility:'preview'}
 ]);
 assert.deepEqual(db.prepare("SELECT product_id,COUNT(*) files FROM commerce_product_files WHERE product_id IN ('beginner-strength-kit','consistency-restart-kit','planning-progress-kit') GROUP BY product_id ORDER BY product_id").all().map(row=>({...row})),[
  {product_id:'beginner-strength-kit',files:12},
  {product_id:'consistency-restart-kit',files:13},
  {product_id:'planning-progress-kit',files:10}
 ]);
 db.close();
});

test('paid and refunded legacy orders activate and revoke the matching version entitlement',async()=>{
 const db=new DatabaseSync(':memory:');apply(db,files());
 db.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run('alice','alice','alice@example.org','2026-01-01');
 db.prepare('INSERT INTO pdf_orders(id,user_id,sku,product_version,status,customer_id,amount_cents,currency,expires_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run('order-new','alice','starter-v1','1.0','paid','cus_new',900,'usd',1,'2026-09-21','2026-09-21');
 const adapter={
  prepare(sql){
   return {bind(...values){
    return {run:async()=>({meta:{changes:Number(db.prepare(sql).run(...values).changes)}})};
   }};
  }
 };
 let row=db.prepare('SELECT * FROM pdf_orders WHERE id=?').get('order-new');await syncCommerceEntitlement(adapter,row);
 assert.equal(db.prepare('SELECT status FROM commerce_entitlements WHERE source_order_id=?').get('order-new').status,'active');
 db.prepare("UPDATE pdf_orders SET status='refunded',updated_at='2026-09-22' WHERE id='order-new'").run();
 row=db.prepare('SELECT * FROM pdf_orders WHERE id=?').get('order-new');await syncCommerceEntitlement(adapter,row);
 assert.deepEqual({...db.prepare('SELECT status,revoked_at FROM commerce_entitlements WHERE source_order_id=?').get('order-new')},{status:'revoked',revoked_at:'2026-09-22'});
 db.close();
});
