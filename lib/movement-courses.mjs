export const movementBase='/knowledge/chinese-wellness/movement';
export const qigongBase=movementBase+'/qigong';
export const qigongBasicsPath=qigongBase+'/basics';

export const movementPublicationStatuses=Object.freeze(['draft','published','withdrawn']);
export const movementSourceStatuses=Object.freeze(['available','unavailable']);
const verifiedAt='2026-09-19';

export const movementSources=Object.freeze([
 {id:'bhqa-baduanjin-gallery',title:'BHQA video gallery — six-minute Baduanjin demonstration',publisher:'British Health Qigong Association',url:'https://healthqigong.org.uk/ytv/',location:'Ba Duan Jin – 6 Mins, mirror demonstration by Faye Yip',source_type:'original_demonstration_provider',status:'available',checked_at:verifiedAt},
 {id:'china-sport-baduanjin-names',title:'Health Qigong · Baduanjin movement names',publisher:'General Administration of Sport of China, Health Qigong Management Centre',url:'https://www.sport.gov.cn/qgzx/n5407/c840284/content.html',location:'The eight named Baduanjin forms',source_type:'official_terminology',status:'available',checked_at:verifiedAt},
 {id:'hk-ehs-tai-chi-gallery',title:'Simplified Tai Chi Chuan — 24 Forms for Healthier Body and Mind',publisher:'Hong Kong Department of Health, Elderly Health Service',url:'https://www.elderly.gov.hk/english/education_and_media_resources/videos_tai_chi_chuan.html',location:'Simplified 24-form Tai Chi reference',source_type:'official_public_health_publisher',status:'available',checked_at:verifiedAt},
 {id:'peter-chen-tai-chi-24',title:'Tai Chi 24 Form Step by Step Instructions',publisher:'Peter Chen',url:'https://www.youtube.com/watch?v=-kJzyrIM1cg',location:'Four-part English step-by-step video series for the standard 24-form sequence',source_type:'independent_instructor_video_series',status:'available',checked_at:'2026-09-22'}
]);

export const movementSourceById=id=>movementSources.find(source=>source.id===id);
const sourceView=id=>{const source=movementSourceById(id);return source&&{source_id:source.id,publisher:source.publisher,url:source.url,location:source.location,checked_at:source.checked_at};};

export const movementPractices=Object.freeze([
 {id:'baduanjin',slug:'baduanjin',name_zh:'八段锦',name_pinyin:'Bāduànjǐn',name_en:'Eight-section brocade',category:'qigong_form',description:'A named qigong form made up of eight movements.',source_ids:['china-sport-baduanjin-names','bhqa-baduanjin-gallery'],status:'published',verified_at:verifiedAt},
 {id:'simplified-24-form-tai-chi',slug:'simplified-24-form-tai-chi',name_zh:'二十四式简化太极拳',name_pinyin:'Èrshísì shì jiǎnhuà tàijíquán',name_en:'Simplified 24-form tai chi',category:'tai_chi_form',description:'The standard 24-form sequence, supported here by an official reference and a four-part English teaching series.',source_ids:['hk-ehs-tai-chi-gallery','peter-chen-tai-chi-24'],status:'published',verified_at:verifiedAt}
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

const unit=({id,title,video,summary,focus,check,order,movement_ids=[],instructors=[],source_id,status='published',video_start=0,video_end,duration_seconds,media_label='Publisher excerpt',spoken_language='Spoken language not verified',caption_status='Caption availability not verified',video_checked_at='2026-09-20'})=>({id,title,video,summary,focus,check,order,movement_ids,instructors,video_source_id:source_id,video_checked_at,video_start,video_end,duration_seconds,media_label,spoken_language,caption_status,access_tier:'free',status,verified_at:verifiedAt,content_kind:'fitrooted_explanation'});
const baduanjinClip=args=>unit({...args,media_label:args.media_label||'Short visual demonstration',spoken_language:'Visual follow-along; use the English guidance on this page',caption_status:'YouTube captions are unavailable'});
const taiChiStep=args=>unit({...args,source_id:'peter-chen-tai-chi-24',instructors:['Peter Chen'],media_label:'English step-by-step lesson',spoken_language:'English spoken instruction',caption_status:'The instructor demonstrates and explains the sequence on screen',video_checked_at:'2026-09-22'});

export const movementCourses=[{
 id:'baduanjin',practice_id:'baduanjin',title:'Baduanjin · 八段锦',subtitle:'Learn eight movements in four short visual clips.',description:'A short preparation, four paired movement clips and one six-minute whole-sequence review.',type:'Short guided study',teacher:'Faye Yip, credited as the demonstrator by the publisher',language:'Short visual demonstrations replace the 30-minute Chinese lectures. English names, observation prompts and safety notes are provided on the page; YouTube captions are unavailable.',source_ids:['bhqa-baduanjin-gallery','china-sport-baduanjin-names'],source:sourceView('bhqa-baduanjin-gallery'),slug:'wellness-baduanjin',color:'jade',unit_count:6,teaching_session_count:0,short_clip_count:4,access_tier:'free',status:'published',verified_at:verifiedAt,
 intro:'Start with the two-minute preparation, open each paired movement clip at its relevant point, then revisit the complete six-minute sequence. The former 30-minute Chinese lectures are no longer used as the main lesson player.',
 lessons:[
 baduanjinClip({id:'prepare',order:1,title:'Prepare your learning space',video:'LXbdrOLy79U',video_start:0,video_end:30,duration_seconds:30,source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],summary:'A two-minute reading and a brief opening view help you prepare before following any movement.',focus:['Place the screen where you can see it without turning away from your standing direction.','Preview unfamiliar movements before following them. Pause the video whenever you need more time.','Keep a comfortable range. Stop if you feel pain, dizziness or unsteadiness.'],check:['Watching is learning; record practice only if you actually practised.','Do not use a video to diagnose a symptom or decide whether an exercise treats it.']}),
 baduanjinClip({id:'movements-1-2',order:2,title:'1–2 · Lift the hands & draw the bow',video:'LXbdrOLy79U',video_start:30,video_end:110,duration_seconds:80,source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:['baduanjin-1','baduanjin-2'],summary:'Open a short excerpt of movements one and two from the publisher’s six-minute mirror demonstration.',focus:['First observe the starting stance and how the hands return between repetitions.','For the upward movement, compare the beginning, raised position and return in the demonstration.','For the bow movement, watch the change between left and right and the stance explanation.'],check:['Do not copy the depth of the instructor’s stance as a personal target.','Pause to review the transition instead of trying to catch up.']}),
 baduanjinClip({id:'movements-3-4',order:3,title:'3–4 · One hand rises & look back',video:'LXbdrOLy79U',video_start:105,video_end:180,duration_seconds:75,source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:['baduanjin-3','baduanjin-4'],summary:'Open a short excerpt of movements three and four from the publisher’s six-minute mirror demonstration.',focus:['Watch the opposite directions of the hands in movement three.','Notice how the instructor returns to the centre before changing sides.','In movement four, observe the head turn together with the arm position.'],check:['Avoid forcing a turn to match someone else’s range.','Keep this as a learning session; there is no required number of repetitions here.']}),
 baduanjinClip({id:'movements-5-6',order:4,title:'5–6 · Shift the body & lower the hands',video:'LXbdrOLy79U',video_start:175,video_end:265,duration_seconds:90,source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:['baduanjin-5','baduanjin-6'],summary:'Open a short excerpt of movements five and six from the publisher’s six-minute mirror demonstration.',focus:['Preview the whole explanation before attempting either unfamiliar movement.','Watch the stance, body shift and return in movement five.','Observe the lowering and return of the body in movement six; touching the feet is not a requirement set by this site.'],check:['Do not chase the lowest position in the demonstration.','If the movement is unclear or uncomfortable, pause and ask a qualified instructor before practising it.']}),
 baduanjinClip({id:'movements-7-8',order:5,title:'7–8 · Extend the fist & raise the heels',video:'LXbdrOLy79U',video_start:260,video_end:350,duration_seconds:90,source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:['baduanjin-7','baduanjin-8'],summary:'Open a short excerpt of movements seven, eight and the closing sequence from the six-minute mirror demonstration.',focus:['Watch the fist extend and return, including the change of side.','Observe the controlled heel raise and return in the final movement.','Notice the closing position rather than stopping abruptly to follow the next video.'],check:['Do not add impact or force to imitate a dramatic movement.','Use the pause control; finishing the recording is not an exercise target.']}),
 baduanjinClip({id:'whole-sequence',order:6,title:'Revisit the whole sequence',video:'LXbdrOLy79U',video_start:0,video_end:370,duration_seconds:370,media_label:'Complete follow-along demonstration',source_id:'bhqa-baduanjin-gallery',instructors:['Faye Yip'],movement_ids:movementCatalog.map(item=>item.id),summary:'Faye Yip demonstrates the six-minute version listed in the association’s gallery. This is a visual follow-along, not individual instruction.',focus:['Watch the order of the eight movements.','Return to a paired movement excerpt for any transition you have not understood.','Record only the minutes you actually practised, separately from watching.'],check:['This shorter demonstration may use different repetition counts from a teaching session.','A completed viewing record does not certify technique.']})
 ]
},{
 id:'tai-chi',practice_id:'simplified-24-form-tai-chi',title:'Tai chi · 太极',subtitle:'Learn the 24-form sequence in four English video lessons.',description:'Four clearer step-by-step lessons that divide the standard 24-form sequence into manageable sections.',type:'Step-by-step video lessons',teacher:'Peter Chen, credited as the instructor and publisher of the linked video series',language:'Each lesson uses English spoken instruction and on-screen movement demonstration. The FitRooted notes help you focus on one transition at a time.',source_ids:['peter-chen-tai-chi-24'],source:sourceView('peter-chen-tai-chi-24'),slug:'beginner-tai-chi',color:'clay',unit_count:4,teaching_session_count:4,access_tier:'free',status:'published',verified_at:'2026-09-22',
 intro:'Work through the standard 24-form sequence one section at a time. These videos move directly into English step-by-step teaching instead of opening with a long lecture or text-heavy presentation.',
 lessons:[
 taiChiStep({id:'observe-1',order:1,title:'Section 1 · Begin the sequence',video:'-kJzyrIM1cg',summary:'Learn the opening section with English instruction and a clear view of the instructor’s movement.',focus:['Watch the feet before adding the arm pattern.','Pause after one transition and replay it from the starting position.','Use the back and front of each movement as landmarks instead of trying to memorise the entire section at once.'],check:['Keep a comfortable stance height instead of copying the instructor’s depth.','A recording cannot assess your balance, joint position or technique.']}),
 taiChiStep({id:'observe-2',order:2,title:'Section 2 · Build the middle sequence',video:'QIMTJl4hbeg',summary:'Continue into the second section with spoken English cues and step-by-step demonstration.',focus:['Notice when the weight changes before the hands complete the transition.','Replay one change of direction before following the whole section.','Connect the end of section one to the first movement shown here only after both feel familiar.'],check:['Pause rather than rushing to catch up with the recording.','Use support or qualified in-person guidance if standing balance is uncertain.']}),
 taiChiStep({id:'observe-3',order:3,title:'Section 3 · Practise direction changes',video:'72VwUKZNSN8',summary:'Learn the third section through direct English explanation and repeated movement demonstration.',focus:['Preview each turn before attempting to follow it.','Separate the foot pattern from the hand pattern when a transition is unfamiliar.','Return to the preceding section if the entry into this lesson is unclear.'],check:['Do not treat the instructor’s range or stance depth as a personal target.','Stop for pain, dizziness or unsteadiness and seek appropriate guidance.']}),
 taiChiStep({id:'observe-4',order:4,title:'Section 4 · Complete and review',video:'UM4YaDL0X3U',summary:'Finish the fourth section, then choose one transition to revisit rather than repeating the whole form automatically.',focus:['Watch how each movement returns into the next starting position.','Practise one unfamiliar transition separately before attempting the full ending.','Review the closing sequence so that you finish deliberately rather than stopping with the video.'],check:['Completing all four videos is a learning milestone, not certification of the form.','Record physical practice only when you actually practised, separately from watching.']})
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
