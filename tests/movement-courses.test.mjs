import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {listCourses,writeCourse} from '../lib/course-store.mjs';
import {movementCourses,publishedMovementCourses,publishedMovementCatalog,movementLearningRoutes,movementSources,movementPractices,movementCatalog,courseRoutes,movementContext,movementPublicationIssues,publicMovementCourses} from '../lib/movement-courses.mjs';
import {courseLearningSummary,validCourseProgress} from '../lib/movement-learning.mjs';
import {routeMap,safeNext} from '../lib/routes.mjs';
import {loginReturnPath} from '../lib/login-return.mjs';
import {handleMember} from '../lib/member-api.mjs';
import {sha256} from '../lib/member-store.mjs';
import {CONSENT_VERSION} from '../lib/member-domain.mjs';
function store(){const sql=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));for(const id of ['a','b'])sql.prepare('INSERT INTO users(id,google_sub,email,created_at) VALUES(?,?,?,?)').run(id,id,id,'2026-01-01');return {sql,prepare:q=>({bind:(...v)=>({run:async()=>({meta:{changes:Number(sql.prepare(q).run(...v).changes)}}),first:async()=>sql.prepare(q).get(...v)||null,all:async()=>({results:sql.prepare(q).all(...v)})})})};}
const progress={op:'progress',course:'baduanjin',lesson:'movements-1-2',revision:0,bookmarked:true,reviewed:['prepare']};
const session={op:'session',course:'baduanjin',lesson:'movements-1-2',revision:0,id:'test-session-123',date:'2026-01-01',minutes:5,kind:'learning',status:'completed'};
test('course routes are real, login returns are allowlisted and learning units have attributed media',()=>{for(const [p] of courseRoutes){assert.ok(routeMap.has(p));assert.equal(loginReturnPath(p),p);assert.equal(safeNext(p),p);}assert.equal(loginReturnPath('//evil.test'),null);assert.equal(safeNext('/knowledge/chinese-wellness/movement/unknown'),'/app');for(const c of movementCourses)for(const l of c.lessons){assert.match(l.video,/^[\w-]{11}$/);assert.ok(l.focus.length>=3);assert.ok(c.source.url.startsWith('https://'));}});
test('movement content has verified sources, structured names and valid publication metadata',()=>{
 assert.deepEqual(movementPublicationIssues(),[]);
 assert.equal(movementSources.length,4);
 assert.equal(movementPractices.length,2);
 assert.equal(movementCatalog.length,8);
 assert.deepEqual(movementCatalog.map(item=>item.order),[1,2,3,4,5,6,7,8]);
 assert.deepEqual(movementCatalog.map(item=>item.name_zh),['两手托天理三焦','左右开弓似射雕','调理脾胃须单举','五劳七伤往后瞧','摇头摆尾去心火','两手攀足固肾腰','攒拳怒目增气力','背后七颠百病消']);
 for(const item of movementCatalog){assert.ok(item.name_pinyin);assert.ok(item.name_en);assert.equal(item.status,'published');assert.match(item.verified_at,/^20\d\d-\d\d-\d\d$/);}
 const baduanjin=publishedMovementCourses.find(course=>course.id==='baduanjin');
 assert.equal(baduanjin.teaching_session_count,0);
 assert.equal(baduanjin.short_clip_count,4);
 assert.deepEqual([...new Set(baduanjin.lessons.map(lesson=>lesson.video))],['LXbdrOLy79U']);
 assert.deepEqual(baduanjin.lessons.slice(1,5).map(lesson=>lesson.video_start),[30,105,175,260]);
 for(const lesson of baduanjin.lessons){assert.ok(lesson.duration_seconds>0);assert.ok(lesson.video_end>lesson.video_start);assert.equal(lesson.caption_status,'YouTube captions are unavailable');}
 assert.deepEqual(baduanjin.lessons.find(lesson=>lesson.id==='movements-1-2').instructors,['Faye Yip']);
 assert.deepEqual(baduanjin.lessons.find(lesson=>lesson.id==='movements-3-4').instructors,['Faye Yip']);
 const taiChi=publishedMovementCourses.find(course=>course.id==='tai-chi');
 assert.equal(taiChi.type,'Step-by-step video lessons');
 assert.equal(taiChi.teaching_session_count,4);
 assert.deepEqual(taiChi.lessons.map(lesson=>lesson.video),['-kJzyrIM1cg','QIMTJl4hbeg','72VwUKZNSN8','UM4YaDL0X3U']);
 for(const lesson of taiChi.lessons){assert.equal(lesson.media_label,'English step-by-step lesson');assert.equal(lesson.spoken_language,'English spoken instruction');assert.deepEqual(lesson.instructors,['Peter Chen']);}
});
test('learning centre publishes eight movement pages only when they map to a real published lesson',()=>{
 assert.equal(publishedMovementCatalog.length,8);
 assert.equal(movementLearningRoutes.length,10);
 const course=publishedMovementCourses.find(item=>item.id==='baduanjin');
 for(const item of publishedMovementCatalog){
  assert.ok(routeMap.has(item.path));
  assert.equal(safeNext(item.path),item.path);
  assert.match(item.path,/\/movement-[1-8]$/);
  assert.ok(course.lessons.find(lesson=>lesson.id===item.lesson_id)?.movement_ids.includes(item.id));
  assert.equal(item.evidence_note,'FitRooted has not identified a verified modern evidence claim for this individual movement.');
 }
});
test('continue learning uses saved records and counts only reviewed movements and completed practice',()=>{
 const course=publishedMovementCourses.find(item=>item.id==='baduanjin');
 const record={course_id:'baduanjin',lesson_id:'movements-3-4',reviewed:['prepare','movements-1-2']};
 const sessions=[{course_id:'baduanjin',lesson_id:'movements-1-2',kind:'practice',status:'completed'},{course_id:'baduanjin',lesson_id:'movements-3-4',kind:'learning',status:'completed'},{course_id:'baduanjin',lesson_id:'movements-5-6',kind:'practice',status:'planned'}];
 const summary=courseLearningSummary(course,record,sessions);
 assert.equal(summary.currentLesson.id,'movements-3-4');
 assert.equal(summary.reviewedCount,2);
 assert.equal(summary.movementCount,2);
 assert.equal(summary.practiceCount,1);
 assert.equal(summary.lessonStatus(course.lessons.find(item=>item.id==='movements-1-2')),'Practised');
 assert.equal(summary.lessonStatus(course.lessons.find(item=>item.id==='movements-3-4')),'Current');
 assert.equal(validCourseProgress([record,{course_id:'missing',lesson_id:'missing'}],publishedMovementCourses).length,1);
});
test('publication gate removes unavailable courses and withdrawn lessons without changing saved ids',()=>{
 const sources=structuredClone(movementSources),courses=structuredClone(movementCourses);
 sources.find(source=>source.id==='bhqa-baduanjin-gallery').status='unavailable';
 assert.deepEqual(publicMovementCourses(courses,sources).map(course=>course.id),['tai-chi']);
 const lesson=courses.find(course=>course.id==='baduanjin').lessons.find(item=>item.id==='movements-1-2');
 lesson.status='withdrawn';
 const visible=publicMovementCourses(courses,movementSources).find(course=>course.id==='baduanjin');
 assert.equal(visible.lessons.some(item=>item.id==='movements-1-2'),false);
 assert.equal(courses.find(course=>course.id==='baduanjin').id,'baduanjin');
});
test('progress persists without becoming physical practice; stale edits and other accounts cannot overwrite',async()=>{const db=store();try{await writeCourse(db,'a',progress);let a=await listCourses(db,'a');assert.equal(a.progress[0].bookmarked,1);assert.deepEqual(a.progress[0].reviewed,['prepare']);assert.equal(a.sessions.length,0);assert.equal((await listCourses(db,'b')).progress.length,0);await assert.rejects(()=>writeCourse(db,'a',progress));await assert.rejects(()=>writeCourse(db,'b',{...progress,revision:1}));await writeCourse(db,'a',{...progress,revision:1,lesson:'movements-3-4',reviewed:['prepare','movements-1-2']});a=await listCourses(db,'a');assert.equal(a.progress[0].lesson_id,'movements-3-4');assert.equal(a.progress[0].revision,2);assert.equal(a.sessions.length,0);}finally{db.sql.close();}});
test('session retries are idempotent and cannot alter another user; cancel is reversible',async()=>{const db=store();try{await writeCourse(db,'a',session);await writeCourse(db,'a',session);assert.equal((await listCourses(db,'a')).sessions.length,1);await assert.rejects(()=>writeCourse(db,'a',{...session,minutes:7}));await assert.rejects(()=>writeCourse(db,'b',{...session,op:'update',revision:1,status:'canceled'}));await writeCourse(db,'a',{...session,op:'update',revision:1,status:'canceled'});await writeCourse(db,'a',{...session,op:'update',revision:2,status:'completed'});assert.equal((await listCourses(db,'a')).sessions[0].status,'completed');db.sql.prepare('DELETE FROM users WHERE id=?').run('a');assert.deepEqual(await listCourses(db,'a'),{progress:[],sessions:[]});}finally{db.sql.close();}});
test('validation rejects fabricated lessons, future completed practice, invalid dates and health fields',async()=>{const db=store();try{for(const bad of [{...progress,lesson:'fake'},{...progress,reviewed:['fake']},{...progress,weight:60},{...session,date:'2099-01-01'},{...session,date:'2026-02-30'},{...session,minutes:0},{...session,kind:'treatment'}])await assert.rejects(()=>writeCourse(db,'a',bad));assert.equal((await listCourses(db,'a')).sessions.length,0);}finally{db.sql.close();}});
test('lesson AI context is selected server-side and rejects unmatched course or article scope',()=>{const q='[course:baduanjin] [lesson:movements-1-2] what should I notice?';const c=movementContext(q,[],'wellness-baduanjin');assert.equal(c.length,1);assert.ok(c[0].observation_notes.length);assert.deepEqual(c[0].movements.map(item=>item.name_zh),['两手托天理三焦','左右开弓似射雕']);assert.equal(movementContext(q,[],'getting-started').length,0);assert.equal(movementContext('[course:fake] [lesson:prepare]',[],'wellness-baduanjin').length,0);assert.equal(movementContext('How about next time?',[{question:q}],'wellness-baduanjin').length,1);});
test('course API requires session, same-origin, CSRF and onboarding before writing',async()=>{const db=store();try{db.sql.prepare('UPDATE users SET adult_confirmed_at=?,consent_version=? WHERE id=?').run('2026-01-01',CONSENT_VERSION,'a');db.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256('a'.repeat(64)),'a','2099-01-01T00:00:00Z','csrf');const env={DB:db,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};const req=(headers={},body=progress)=>new Request('https://fitrooted.com/api/courses',{method:'POST',headers:{cookie:'__Host-fitrooted='+'a'.repeat(64),origin:'https://fitrooted.com','x-csrf-token':'csrf','content-type':'application/json',...headers},body:JSON.stringify(body)});assert.equal((await handleMember(req({cookie:''}),env)).status,401);assert.equal((await handleMember(req({origin:'https://evil.test'}),env)).status,403);assert.equal((await handleMember(req({'x-csrf-token':'wrong'}),env)).status,403);assert.equal((await handleMember(req(),env)).status,200);const r=await handleMember(req({},{op:'list'}),env);assert.equal((await r.json()).progress.length,1);}finally{db.sql.close();}});
test('signed-in learning record completes session, save, practice, reload and home-return flow',async()=>{const db=store(),token='e'.repeat(64),cookie='__Host-fitrooted='+token;try{
 db.sql.prepare('UPDATE users SET email=?,adult_confirmed_at=?,consent_version=? WHERE id=?').run('learner@example.test','2026-01-01',CONSENT_VERSION,'a');
 db.sql.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,csrf) VALUES(?,?,?,?)').run(await sha256(token),'a','2099-01-01T00:00:00Z','learning-csrf');
 const env={DB:db,AUTH_ENABLED:'true',PRIVACY_READY:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SITE_URL:'https://fitrooted.com'};
 const call=(path,body,method=body?'POST':'GET')=>handleMember(new Request('https://fitrooted.com'+path,{method,headers:{cookie,origin:'https://fitrooted.com','x-csrf-token':'learning-csrf','content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),env);
 const auth=await (await call('/api/auth/session')).json();assert.equal(auth.authenticated,true);assert.equal(auth.onboarded,true);assert.equal(auth.csrf,'learning-csrf');
 assert.equal((await call('/api/courses',{op:'progress',course:'baduanjin',lesson:'movements-3-4',revision:0,bookmarked:true,reviewed:['prepare','movements-1-2']})).status,200);
 assert.equal((await call('/api/courses',{op:'session',course:'baduanjin',lesson:'movements-3-4',revision:0,id:'e2e-practice-123',date:'2026-09-19',minutes:8,kind:'practice',status:'completed'})).status,200);
 const loaded=await (await call('/api/courses',{op:'list'})).json();assert.equal(loaded.progress[0].lesson_id,'movements-3-4');assert.deepEqual(loaded.progress[0].reviewed,['prepare','movements-1-2']);assert.equal(loaded.sessions[0].kind,'practice');assert.equal(loaded.sessions[0].status,'completed');
 const home=await (await call('/api/wellness-home')).json();assert.equal(home.items[0].label,'SAVED LESSON');assert.match(home.items[0].href,/\/baduanjin\/movements-3-4$/);
 assert.equal((await handleMember(new Request('https://fitrooted.com/api/courses',{method:'POST',headers:{origin:'https://fitrooted.com','content-type':'application/json'},body:JSON.stringify({op:'list'})}),env)).status,401);
 }finally{db.sql.close();}});
