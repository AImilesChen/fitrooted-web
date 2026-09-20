import test from 'node:test';
import assert from 'node:assert/strict';
import {wellnessHomeHighlights} from '../lib/wellness-directions.mjs';
import {movementCourses} from '../lib/movement-courses.mjs';
import {routeMap} from '../lib/routes.mjs';

test('Chinese Wellness home highlights reference published routes and distinct content',()=>{
 const slugs=[...wellnessHomeHighlights.routines.map(x=>x.slug),...wellnessHomeHighlights.questions];
 assert.equal(new Set(slugs).size,slugs.length);
 for(const slug of slugs)assert.ok(routeMap.has('/answers/'+slug),slug);
 for(const course of movementCourses)assert.ok(routeMap.has('/knowledge/chinese-wellness/movement/'+course.id));
 for(const path of ['/knowledge/chinese-wellness/recipes','/knowledge/chinese-wellness/meals','/knowledge/chinese-wellness/routines','/knowledge/chinese-wellness/seasons/other','/start'])assert.ok(routeMap.has(path),path);
 assert.equal(wellnessHomeHighlights.questions.length,4);
 assert.equal(wellnessHomeHighlights.routines.length,2);
});
