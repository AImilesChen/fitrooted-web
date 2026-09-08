export function selectEvaluationCases(cases,value=''){
 const ids=value.trim()?value.split(',').map(id=>id.trim()):cases.map(c=>c.id);
 if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!cases.some(c=>c.id===id)))throw new Error('Use unique existing fixed case IDs only');
 return cases.filter(c=>ids.includes(c.id));
}
