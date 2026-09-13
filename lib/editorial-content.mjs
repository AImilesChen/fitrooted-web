// Published general education, with explicit AI-assisted review disclosure.
// This is not a claim of professional or clinical approval.
import {firstSources,firstAnswers} from './first-answers.mjs';
import {expandedSources,expandedAnswers} from './expanded-answers.mjs';
import {wellnessSources,wellnessAnswers} from './wellness-content.mjs';
export const sources=[...firstSources,...expandedSources,...wellnessSources];
export const knowledgeNodes=[...firstAnswers,...expandedAnswers,...wellnessAnswers];
