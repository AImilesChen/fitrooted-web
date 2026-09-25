import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('activity page explains how records become review data and offers the next step',async()=>{
 const component=await readFile(new URL('../components/planning-workspace.jsx',import.meta.url),'utf8');
 const member=await readFile(new URL('../components/member-app.jsx',import.meta.url),'utf8');
 for(const copy of ['RECORD → REVIEW → ADJUST','Save completed activity · Free','Your record is ready for review.','Review recorded activity','No AI task was used and your plan was not changed.'])assert.ok(component.includes(copy),copy);
 assert.ok(component.indexOf('Add one activity you completed')<component.indexOf('Your last 7 days are ready to build on.'),'the primary recording action should precede the secondary summary');
 assert.ok(component.indexOf('Recent activity')<component.indexOf('Add several completed activities'),'bulk import should follow the primary record history');
 assert.match(member,/Other records — not included in activity totals/);
});
