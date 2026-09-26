import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const member=read('../components/member-app.jsx');
const library=read('../components/knowledge-workspace.jsx');
const account=read('../components/account-workspace.jsx');
const commerce=read('../components/pdf-commerce.jsx');
const css=read('../app/layout-refinement.css')+read('../app/globals.css');

test('member release states cover first sign-in, empty records, expired access, withdrawn content and API failure',()=>{
 assert.match(member,/FIRST SIGN-IN · ONE REQUIRED STEP/);
 assert.match(member,/No health profile, payment or AI permission is required/);
 assert.match(library,/Nothing saved yet/);
 assert.match(library,/No reading history yet/);
 assert.match(library,/No Knowledge Paths available/);
 assert.match(account,/Membership \$\{previousMembership\.state\}/);
 assert.match(account,/purchased Kits, Context and manual records remain available/);
 assert.match(library,/public content is currently unavailable/);
 assert.match(member,/We could not load your account/);
 assert.match(member,/onRetry=\{retryLoad\}/);
 assert.match(member,/Your account data has not been changed/);
 assert.match(commerce,/Could not load purchases/);
 assert.match(commerce,/>Retry</);
});

test('member Library and Account retain mobile and keyboard-operable controls',()=>{
 assert.match(css,/\.member-tabs\{overflow-x:auto/);
 assert.match(css,/\.member-tabs a\{min-height:44px/);
 assert.match(css,/@media\(max-width:600px\).*\.member-load-state/);
 assert.match(css,/\*:focus-visible\{outline:3px/);
 assert.doesNotMatch(member,/onMouseEnter|onMouseOver/);
 assert.doesNotMatch(library,/onMouseEnter|onMouseOver/);
 assert.doesNotMatch(account,/onMouseEnter|onMouseOver/);
});

test('all D1 migrations apply in filename order and expose the current member schema',()=>{
 const sql=new DatabaseSync(':memory:');
 const names=readdirSync(new URL('../migrations/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort();
 assert.equal(names.at(-1),'0033_product_feedback.sql');
 for(const name of names)sql.exec(read(`../migrations/${name}`));
 const tables=new Set(sql.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row=>row.name));
 for(const name of ['users','subscriptions','saved_actions','saved_knowledge','user_knowledge_progress','knowledge_plan_items','plans','activity_logs','activity_reviews','product_feedback','pdf_orders','commerce_order_items'])assert.ok(tables.has(name),name);
 const planColumns=new Set(sql.prepare('PRAGMA table_info(plans)').all().map(row=>row.name));
 assert.ok(planColumns.has('backup_plan'));
 assert.equal(sql.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
 sql.close();
});
