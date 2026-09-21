import {projectKnowledge} from './knowledge-access.mjs';
export function publicEditorial(editorial,viewer={status:'guest'},policies){return projectKnowledge(editorial,viewer,policies);}
