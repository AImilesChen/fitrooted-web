import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewPeriodSummary,weeklyActivityTrend} from '../lib/activity-review-summary.mjs';

const logs=[
 {id:'a',date:'2026-09-20',timezone:'UTC',minutes:20,plan_version_id:'p1'},
 {id:'b',date:'2026-09-23',timezone:'UTC',minutes:25,plan_version_id:null},
 {id:'c',date:'2026-09-14',timezone:'UTC',minutes:15,plan_version_id:'p1'},
 {id:'d',date:'2026-09-23',timezone:'Europe/London',minutes:90,plan_version_id:'p1'},
];

test('review summary compares equal calendar periods without mixing time zones',()=>{
 const result=reviewPeriodSummary(logs,{from:'2026-09-19',to:'2026-09-25',timezone:'UTC'});
 assert.deepEqual(result.current,{entries:2,days:2,minutes:45,linked:1});
 assert.deepEqual(result.previous,{entries:1,days:1,minutes:15,linked:1});
 assert.deepEqual(result.previousRange,{from:'2026-09-12',to:'2026-09-18'});
 assert.deepEqual(result.change,{entries:1,days:1,minutes:30});
});

test('eight-week trend ends on the selected period and keeps empty weeks honest',()=>{
 const trend=weeklyActivityTrend(logs,'2026-09-25','UTC');
 assert.equal(trend.length,8);
 assert.deepEqual(trend.at(-1),{from:'2026-09-19',to:'2026-09-25',label:'09-19–09-25',entries:2,days:2,minutes:45,linked:1});
 assert.equal(trend.filter(week=>week.entries===0).length,6);
});

test('temporarily incomplete date controls do not break the review page',()=>{
 assert.equal(weeklyActivityTrend(logs,'','UTC').length,0);
 assert.deepEqual(reviewPeriodSummary(logs,{from:'',to:'2026-09-25',timezone:'UTC'}).current,{entries:0,days:0,minutes:0,linked:0});
});
