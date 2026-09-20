export const movementBase='/knowledge/chinese-wellness/movement';
export const qigongBase=movementBase+'/qigong';
export const qigongBasicsPath=qigongBase+'/basics';

export const movementPublicationStatuses=Object.freeze(['draft','published','withdrawn']);
export const movementSourceStatuses=Object.freeze(['available','unavailable']);
const verifiedAt='2026-09-19';

export const movementSources=Object.freeze([
 {id:'bhqa-baduanjin-gallery',title:'BHQA video gallery — Baduanjin teaching sessions',publisher:'British Health Qigong Association',url:'https://healthqigong.org.uk/ytv/',location:'Baduanjin Public Welfare, Public Welfare2, 7–8 May 2020 and Ba Duan Jin – 6 Mins',source_type:'original_teaching_provider',status:'available',checked_at:verifiedAt},
 {id:'china-sport-baduanjin-names',title:'Health Qigong · Baduanjin movement names',publisher:'General Administration of Sport of China, Health Qigong Management Centre',url:'https://www.sport.gov.cn/qgzx/n5407/c840284/content.html',location:'The eight named Baduanjin forms',source_type:'official_terminology',status:'available',checked_at:verifiedAt},
 {id:'hk-ehs-tai-chi-gallery',title:'Simplified Tai Chi Chuan — 24 Forms for Healthier Body and Mind',publisher:'Hong Kong Department of Health, Elderly Health Service',url:'https://www.elderly.gov.hk/english/education_and_media_resources/videos_tai_chi_chuan.html',location:'Highlights of Tai Chi Chuan Demonstration; four video excerpts',source_type:'official_public_health_publisher',status:'available',checked_at:verifiedAt}
]);

export const movementSourceById=id=>movementSources.find(source=>source.id===id);
const sourceView=id=>{const source=movementSourceById(id);return source&&{source_id:source.id,publisher:source.publisher,url:source.url,location:source.location,checked_at:source.checked_at};};

export const movementPractices=Object.freeze([
 {id:'baduanjin',slug:'baduanjin',name_zh:'八段锦',name_pinyin:'Bāduànjǐn',name_en:'Eight-section brocade',category:'qigong_form',description:'A named qigong form made up of eight movements.',source_ids:['china-sport-baduanjin-names','bhqa-baduanjin-gallery'],status:'published',verified_at:verifiedAt},
 {id:'simplified-24-form-tai-chi',slug:'simplified-24-form-tai-chi',name_zh:'二十四式简化太极拳',name_pinyin:'Èrshísì shì jiǎnhuà tàijíquán',name_en:'Simplified 24-form tai chi',category:'tai_chi_form',description:'The form named by the Hong Kong Department of Health for its four supplementary demonstration excerpts.',source_ids:['hk-ehs-tai-chi-gallery'],status:'published',verified_at:verifiedAt}
]);

const lessonForMovement=order=>'movements-'+(order%2?order:order-1)+'-'+(order%2?order+1:order);
const movement=(id,order,name_zh,name_pinyin,name_en)=>({id,practice_id:'baduanjin',lesson_id:lessonForMovement(order),order,path:movementBase+'/baduanjin/movement-'+order,name_zh,name_pinyin,name_en,translation_note:'The English wording is a FitRooted translation of the traditional title, not a modern health claim.',culture_note:'This traditional title is presented as cultural context. It is not a physiological statement.',traditional_note:'Traditional wording can describe the movement through historical concepts. FitRooted does not present that wording as modern clinical evidence.',evidence_note:'FitRooted has not identified a verified modern evidence claim for this individual movement.',observation_notes:[],source_ids:['china-sport-baduanjin-names'],status:'published',verified_at:verifiedAt});

export const movementCatalog=Object.freeze([
 movement('baduanjin-1',1,'两手托天理三焦','Liǎng shǒu tuō tiān lǐ sānjiāo','Two hands hold up the sky and regulate the Sanjiao'),
 movement('baduanjin-2',2,'左右开弓似射雕','Zuǒ yòu kāi gōng sì shè diāo','Draw the bow left and right as if shooting a hawk'),
 movement('baduanjin-3',3,'调理脾胃须单举','Tiáolǐ píwèi xū dān jǔ','Raise one hand to regulate the spleen and stomach'),
 movement('baduanjin-4',4,'五劳七伤往后瞧','Wǔ láo qī shāng wǎng hòu qiáo','Look backward for the five strains and seven impairments'),
 movement('baduanjin-5',5,'摇头摆尾去心火','Yáo tóu bǎi wěi qù xīnhuǒ','Sway the head and tail to clear heart fire'),
 movement('baduanjin-6',6,'两手攀足固肾腰','Liǎng shǒu pān zú gù shèn yāo','Clasp the feet to strengthen the kidneys and waist'),
 movement('baduanjin-7',7,'攒拳怒目增气力','Cuán quán nù mù zēng qìlì','Clench the fists and glare to increase strength'),
 movement('baduanjin-8',8,'背后七颠百病消','Bèihòu qī diān bǎibìng xiāo','Raise and lower the heels seven times to dispel illness')
]);

export const movementById=id=>movementCatalog.find(item=>item.id===id);

const unit=({id,title,video,summary,focus,check,order,movement_ids=[],instructors=[],source_id,status='published'})=>({id,title,video,summary,focus,check,order,movement_ids,instructors,video_source_id:source_id,video_checked_at:'2026-09-14',video_start:null,video_end:null,access_tier:'free',status,verified_at:verifiedAt,content_kind:'fitrooted_explanation'});

export const movementCourses=[{
 id:'baduanjin',practice_id:'baduanjin',title:'Baduanjin · 八段锦',subtitle:'Learn eight movements in four teaching sessions.',description:'Preparation, four paired teaching sessions and a shorter whole-sequence review.',type:'Step-by-step teaching',teacher:'Faye Yip and Li Hui, credited per lesson below',language:'The gallery identifies Chinese and English teaching across the collection. FitRooted does not claim translated subtitles for these videos.',source_ids:['bhqa-baduanjin-gallery','china-sport-baduanjin-names'],source:sourceView('bhqa-baduanjin-gallery'),slug:'wellness-baduanjin',color:'jade',unit_count:6,teaching_session_count:4,access_tier:'free',status:'published',verified_at:verifiedAt,
 intro:'Start with preparation, work through the paired teaching sessions, then revisit the sequence. These are independently published lessons organised by FitRooted, not a FitRooted instructor certification.',
 lessons:[
 unit({id:'prepare',order:1,title:'Prepare your learning space',video:'X_J6EtM0Knw',source_id:'bhqa-baduanjin-gallery',summary:'Use the publisher’s preparation video to set up a viewing and learning session before deciding what to try.',focus:['Place the screen where you can see it without turning away from your standing direction.','Preview unfamiliar movements before following them. Pause the video whenever you need more time.','Keep a comfortable range. Stop if you feel pain, dizziness or unsteadiness.'],check:['Watching is learning; record practice only if you actually practised.','Do not use a video to diagnose a symptom or decide whether an exercise treats it.']}),
 unit({id:'movements-1-2',order:2,title:'1–2 · Lift the hands & draw the bow',video:'On5-IXl1aUs',source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:['baduanjin-1','baduanjin-2'],summary:'The publisher’s first public-welfare teaching session covers preparation, movement one and movement two.',focus:['First observe the starting stance and how the hands return between repetitions.','For the upward movement, compare the beginning, raised position and return in the demonstration.','For the bow movement, watch the change between left and right and the stance explanation.'],check:['Do not copy the depth of the instructor’s stance as a personal target.','Pause to review the transition instead of trying to catch up.']}),
 unit({id:'movements-3-4',order:3,title:'3–4 · One hand rises & look back',video:'_98Gi49t1MU',source_id:'bhqa-baduanjin-gallery',instructors:['Li Hui'],movement_ids:['baduanjin-3','baduanjin-4'],summary:'The second public-welfare session reviews the starting material and introduces movements three and four.',focus:['Watch the opposite directions of the hands in movement three.','Notice how the instructor returns to the centre before changing sides.','In movement four, observe the head turn together with the arm position.'],check:['Avoid forcing a turn to match someone else’s range.','Keep this as a learning session; there is no required number of repetitions here.']}),
 unit({id:'movements-5-6',order:4,title:'5–6 · Shift the body & lower the hands',video:'Nxo4-JR6_7U',source_id:'bhqa-baduanjin-gallery',instructors:['Li Hui'],movement_ids:['baduanjin-5','baduanjin-6'],summary:'The 7 May teaching session revisits movements one to four and explains movements five and six.',focus:['Preview the whole explanation before attempting either unfamiliar movement.','Watch the stance, body shift and return in movement five.','Observe the lowering and return of the body in movement six; touching the feet is not a requirement set by this site.'],check:['Do not chase the lowest position in the demonstration.','If the movement is unclear or uncomfortable, pause and ask a qualified instructor before practising it.']}),
 unit({id:'movements-7-8',order:5,title:'7–8 · Extend the fist & raise the heels',video:'oBQqBShMzjM',source_id:'bhqa-baduanjin-gallery',instructors:['Li Hui'],movement_ids:['baduanjin-7','baduanjin-8'],summary:'The 8 May session reviews earlier movements, then explains the final two and the closing sequence.',focus:['Watch the fist extend and return, including the change of side.','Observe the controlled heel raise and return in the final movement.','Notice the closing position rather than stopping abruptly to follow the next video.'],check:['Do not add impact or force to imitate a dramatic movement.','Use the pause control; finishing the recording is not an exercise target.']}),
 unit({id:'whole-sequence',order:6,title:'Revisit the whole sequence',video:'LXbdrOLy79U',source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:movementCatalog.map(item=>item.id),summary:'Faye Yip demonstrates the shorter version listed in the association’s gallery. This is a demonstration, not individual instruction.',focus:['Watch the order of the eight movements.','Return to a teaching session for any transition you have not understood.','Record only the minutes you actually practised, separately from watching.'],check:['This shorter demonstration may use different repetition counts from a teaching session.','A completed viewing record does not certify technique.']})
 ]
},{
 id:'tai-chi',practice_id:'simplified-24-form-tai-chi',title:'Tai chi · 太极',subtitle:'Study four 24-form demonstration excerpts.',description:'Four supplementary demonstration excerpts published by the Hong Kong Department of Health.',type:'Guided observation & revision',teacher:'Demonstrators presented by the Hong Kong Department of Health; individual names are not asserted by FitRooted',language:'The official English resource page presents four demonstration excerpts. Per-video spoken language and subtitle availability remain unverified.',source_ids:['hk-ehs-tai-chi-gallery'],source:sourceView('hk-ehs-tai-chi-gallery'),slug:'beginner-tai-chi',color:'clay',unit_count:4,teaching_session_count:0,access_tier:'free',status:'published',verified_at:verifiedAt,
 intro:'The publisher describes these excerpts as supplementary material for people with some initial understanding or learning with a teacher. Start by observing; this collection is not a complete zero-experience 24-form course.',
 lessons:[
 unit({id:'observe-1',order:1,title:'Demonstration excerpt 1',video:'Xy528n_135M',source_id:'hk-ehs-tai-chi-gallery',summary:'Observe the first excerpt in the publisher’s four-video collection.',focus:['Preview the foot placement before trying to follow the upper body.','Pause to compare the beginning and end of one transition.','Write down a practical question for your teacher.'],check:['Do not infer an unseen angle from the front view.','Use the publisher’s lesson labels rather than assuming this excerpt contains the whole form.']}),
 unit({id:'observe-2',order:2,title:'Demonstration excerpt 2',video:'W4BBqJSGC08',source_id:'hk-ehs-tai-chi-gallery',summary:'Continue with the second published excerpt.',focus:['Watch when the feet move relative to the arms.','Replay one transition at a time.','Keep the pace of learning separate from the pace of the video.'],check:['Do not rush a step to catch up with the recording.','A recording cannot assess your balance or technique.']}),
 unit({id:'observe-3',order:3,title:'Demonstration excerpt 3',video:'bnCPB40EqEo',source_id:'hk-ehs-tai-chi-gallery',summary:'Use the third excerpt to review the demonstrated sequence.',focus:['Notice the direction changes.','Pause before an unfamiliar section.','Return to the preceding excerpt if the sequence is unclear.'],check:['Avoid treating the instructor’s range as a target.','Ask a teacher about movements that remain unclear.']}),
 unit({id:'observe-4',order:4,title:'Demonstration excerpt 4',video:'LiI_4lxEBss',source_id:'hk-ehs-tai-chi-gallery',summary:'Finish the publisher’s four-excerpt collection and choose a section to revisit.',focus:['Observe the demonstrated transitions before trying to follow.','Compare one movement with its preceding position.','Choose a specific question to bring to your next taught session.'],check:['Finishing all four excerpts is a viewing milestone, not certification of the complete form.','Record practice only if you actually practised.']})
 ]
}];

const sourceAvailable=(id,sources)=>sources.some(source=>source.id===id&&source.status==='available');
const itemPublished=(item,sources)=>item.status==='published'&&item.source_ids.every(id=>sourceAvailable(id,sources));
export function publicMovementCourses(courses=movementCourses,sources=movementSources,practices=movementPractices,movements=movementCatalog){
 const publishedPracticeIds=new Set(practices.filter(item=>itemPublished(item,sources)).map(item=>item.id));
 const publishedMovementIds=new Set(movements.filter(item=>itemPublished(item,sources)).map(item=>item.id));
 return courses.filter(course=>course.status==='published'&&publishedPracticeIds.has(course.practice_id)&&course.source_ids.every(id=>sourceAvailable(id,sources))).map(course=>({...course,lessons:course.lessons.filter(lesson=>lesson.status==='published'&&sourceAvailable(lesson.video_source_id,sources)&&lesson.movement_ids.every(id=>publishedMovementIds.has(id)))})).filter(course=>course.lessons.length>0);
}

export const publishedMovementCourses=publicMovementCourses();
export const courseById=id=>publishedMovementCourses.find(course=>course.id===id);
export const courseRoutes=publishedMovementCourses.flatMap(course=>[[movementBase+'/'+course.id,course.title],...course.lessons.map(lesson=>[movementBase+'/'+course.id+'/'+lesson.id,course.title+': '+lesson.title])]);
const publishedBaduanjin=courseById('baduanjin');
export const publishedMovementCatalog=movementCatalog.filter(item=>itemPublished(item,movementSources)&&publishedBaduanjin?.lessons.some(lesson=>lesson.id===item.lesson_id&&lesson.movement_ids.includes(item.id)));
export const publishedMovementByOrder=order=>publishedMovementCatalog.find(item=>item.order===Number(order));
export const movementLearningRoutes=[
 [qigongBase,'Qigong learning centre'],
 [qigongBasicsPath,'Qigong basics'],
 ...publishedMovementCatalog.map(item=>[item.path,'Baduanjin '+item.order+': '+item.name_en])
];

export function movementPublicationIssues(courses=movementCourses,sources=movementSources,practices=movementPractices,movements=movementCatalog){
 const issues=[],unique=(items,label)=>{const ids=items.map(item=>item.id);if(new Set(ids).size!==ids.length)issues.push('DUPLICATE_'+label+'_ID');};
 unique(sources,'SOURCE');unique(practices,'PRACTICE');unique(movements,'MOVEMENT');unique(courses,'COURSE');
 for(const source of sources){if(!movementSourceStatuses.includes(source.status))issues.push('INVALID_SOURCE_STATUS:'+source.id);if(!/^https:\/\//.test(source.url)||!/^20\d\d-\d\d-\d\d$/.test(source.checked_at))issues.push('INVALID_SOURCE:'+source.id);}
 for(const item of [...practices,...movements,...courses]){if(!movementPublicationStatuses.includes(item.status))issues.push('INVALID_PUBLICATION_STATUS:'+item.id);if(!item.source_ids?.length||item.source_ids.some(id=>!sources.some(source=>source.id===id)))issues.push('INVALID_SOURCE_REFERENCE:'+item.id);}
 const movementIds=new Set(movements.map(item=>item.id)),practiceIds=new Set(practices.map(item=>item.id));
 for(const item of movements){if(!practiceIds.has(item.practice_id)||!item.name_zh||!item.name_pinyin||!item.name_en||!item.lesson_id||!item.path)issues.push('INVALID_MOVEMENT:'+item.id);}
 for(const course of courses){
  if(!practiceIds.has(course.practice_id)||course.unit_count!==course.lessons.length)issues.push('INVALID_COURSE:'+course.id);
  const lessonIds=course.lessons.map(lesson=>lesson.id),orders=course.lessons.map(lesson=>lesson.order);
  if(new Set(lessonIds).size!==lessonIds.length||new Set(orders).size!==orders.length)issues.push('DUPLICATE_LESSON:'+course.id);
  for(const lesson of course.lessons){if(!movementPublicationStatuses.includes(lesson.status)||!/^[-\w]{11}$/.test(lesson.video)||!/^20\d\d-\d\d-\d\d$/.test(lesson.video_checked_at)||!sources.some(source=>source.id===lesson.video_source_id)||lesson.movement_ids.some(id=>!movementIds.has(id)))issues.push('INVALID_LESSON:'+course.id+':'+lesson.id);}
 }
 const baduanjin=courses.find(course=>course.id==='baduanjin');
 for(const item of movements){const lesson=baduanjin?.lessons.find(value=>value.id===item.lesson_id);if(!lesson?.movement_ids.includes(item.id))issues.push('INVALID_MOVEMENT_LESSON:'+item.id);}
 return issues;
}

export function movementContext(question,history=[],slug){
 const text=[question,...history.slice(-2).map(item=>item.question||'')].join(' ');
 const course=publishedMovementCourses.find(item=>item.slug===slug&&(text.includes('[course:'+item.id+']')||text.includes(item.title)));if(!course)return [];
 const lessonId=question.match(/\[lesson:([a-z0-9-]+)\]/)?.[1]||course.lessons.find(item=>question.includes(item.title))?.id||text.match(/\[lesson:([a-z0-9-]+)\]/)?.[1]||course.lessons.find(item=>text.includes(item.title))?.id;
 const lesson=course.lessons.find(item=>item.id===lessonId);if(!lesson)return [];
 return [{title:course.title+' — '+lesson.title,url:movementBase+'/'+course.id+'/'+lesson.id,summary:lesson.summary,observation_notes:lesson.focus,practice_limits:lesson.check,movements:lesson.movement_ids.map(movementById).filter(Boolean).map(item=>({name_zh:item.name_zh,name_pinyin:item.name_pinyin,name_en:item.name_en})),source:movementSourceById(lesson.video_source_id),scope:'Original FitRooted study notes accompanying the named video. Not a transcript, movement assessment, treatment or exercise prescription. Do not invent unseen movement details or claim to have watched the user.'}];
}
