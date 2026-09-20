export function courseLearningSummary(course,progress,sessions=[]){
 const reviewed=new Set(Array.isArray(progress?.reviewed)?progress.reviewed:[]);
 const completedPractice=sessions.filter(item=>item.course_id===course.id&&item.kind==='practice'&&item.status==='completed');
 const practisedLessons=new Set(completedPractice.map(item=>item.lesson_id));
 const seenMovements=new Set(course.lessons.filter(lesson=>reviewed.has(lesson.id)).flatMap(lesson=>lesson.movement_ids));
 const currentLesson=course.lessons.find(lesson=>lesson.id===progress?.lesson_id)||course.lessons[0];
 return {
  currentLesson,
  reviewedCount:course.lessons.filter(lesson=>reviewed.has(lesson.id)).length,
  movementCount:seenMovements.size,
  practiceCount:completedPractice.length,
  lessonStatus:lesson=>practisedLessons.has(lesson.id)?'Practised':reviewed.has(lesson.id)?'Watched':lesson.id===currentLesson?.id&&progress?'Current':'Not marked'
 };
}

export function validCourseProgress(progress,courses){
 return (progress||[]).map(record=>{
  const course=courses.find(item=>item.id===record.course_id);
  const lesson=course?.lessons.find(item=>item.id===record.lesson_id);
  return course&&lesson?{record,course,lesson}:null;
 }).filter(Boolean);
}
