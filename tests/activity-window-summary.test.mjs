import test from 'node:test';
import assert from 'node:assert/strict';
import {activityWindowSummary} from '../lib/activity-window-summary.mjs';

test('activity overview uses the same seven-day facts a review can use',()=>{
 const summary=activityWindowSummary([
  {date:'2026-09-19',timezone:'UTC',minutes:10,plan_version_id:'p1'},
  {date:'2026-09-19',timezone:'UTC',minutes:20},
  {date:'2026-09-25',timezone:'UTC',minutes:21,plan_version_id:'p1'},
  {date:'2026-09-18',timezone:'UTC',minutes:99},
  {date:'2026-09-25',timezone:'Europe/London',minutes:40},
 ],'2026-09-25','UTC');
 assert.deepEqual(summary,{from:'2026-09-19',to:'2026-09-25',timezone:'UTC',entries:3,days:2,minutes:51,linked:2});
});

test('activity overview handles an empty or malformed record set honestly',()=>{
 assert.deepEqual(activityWindowSummary(null,'2026-09-25','UTC'),{from:'2026-09-19',to:'2026-09-25',timezone:'UTC',entries:0,days:0,minutes:0,linked:0});
 assert.equal(activityWindowSummary([{date:'2026-09-25',timezone:'UTC',minutes:'unknown'}],'2026-09-25','UTC').minutes,0);
});
