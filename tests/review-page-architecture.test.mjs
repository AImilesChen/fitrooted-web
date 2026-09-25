import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('review page reads records first, offers a complete free path and makes AI optional',async()=>{
 const component=await readFile(new URL('../components/planning-workspace.jsx',import.meta.url),'utf8');
 for(const copy of ['AUTOMATICALLY READ FROM ACTIVITY','No activity needs to be entered again.','How this period compares','Free weekly review','without using AI','optional — not required for either review','The free review does not use AI.'])assert.ok(component.includes(copy),copy);
 assert.ok(component.indexOf('Records included')<component.indexOf('YOUR WEEKLY REVIEW'));
 assert.ok(component.indexOf('AI reflection and next-week suggestions')<component.indexOf('Free weekly review'));
 assert.ok(component.indexOf('AI reflection and next-week suggestions')<component.indexOf('Add context about this week'));
});

test('AI review is the recommended route with trial, member and post-result membership states',async()=>{
 const component=await readFile(new URL('../components/planning-workspace.jsx',import.meta.url),'utf8');
 for(const copy of ['RECOMMENDED · AI COACH','Use my free AI weekly review','Generate AI weekly review · 1 task','Unlock weekly AI reviews','CONTINUE WITH WEEKLY AI REVIEWS','See Membership options'])assert.ok(component.includes(copy),copy);
 assert.match(component,/hasAiResult&&!activeMember/);
});
