const topicDefinitions=Object.freeze({
 'fat-loss':Object.freeze({title:'Fat loss & cardio',label:'FAT LOSS',description:'Understand what activity can contribute, how strength and cardio fit together, and which progress signals are useful.',start:'realistic-fat-loss',path:Object.freeze(['realistic-fat-loss','strength-and-cardio','track-without-weight'])}),
 'strength-training':Object.freeze({title:'Strength training',label:'STRENGTH TRAINING',description:'Build a manageable beginner structure, choose equipment and progress one clear step at a time.',start:'getting-started',path:Object.freeze(['getting-started','home-equipment','progress-gradually'])}),
 recovery:Object.freeze({title:'Recovery & routines',label:'HABITS & RECOVERY',description:'Create repeatable routines, make busy weeks smaller and return after an interruption without trying to catch up.',start:'restart-after-break',path:Object.freeze(['restart-after-break','busy-week','staying-consistent'])}),
 nutrition:Object.freeze({title:'Everyday nutrition',label:'EVERYDAY NUTRITION',description:'Read food information in context and build ordinary meals without turning one label or one meal into a verdict.',start:'balanced-meals',path:Object.freeze(['balanced-meals','food-labels','wellness-meal-building'])}),
});

export function topicDefinition(slug){return topicDefinitions[slug]||null;}
export function topicSlugs(){return Object.keys(topicDefinitions);}

export function buildTopicHub(slug,nodes,sources,cards){
 const definition=topicDefinition(slug);if(!definition)return null;
 const answers=nodes.filter(node=>node.status==='published'&&node.topic===slug);
 const bySlug=new Map(answers.map(answer=>[answer.slug,answer]));
 const start=bySlug.get(definition.start)||answers[0]||null;
 const path=definition.path.map(id=>bySlug.get(id)).filter(Boolean);
 const topicCards=cards.filter(card=>(card.topic==='training'?'strength-training':card.topic)===slug&&card.related_ids.some(id=>bySlug.has(id)));
 const sourceIds=new Set(answers.flatMap(answer=>answer.source_ids||(answer.claims||[]).map(claim=>claim.source_id)));
 const relatedSources=sources.filter(source=>sourceIds.has(source.id)).map(source=>({...source,answerCount:answers.filter(answer=>(answer.source_ids||(answer.claims||[]).map(claim=>claim.source_id)).includes(source.id)).length,claimCount:answers.reduce((sum,answer)=>sum+(answer.claims||[]).filter(claim=>claim.source_id===source.id).length,0)})).sort((a,b)=>b.answerCount-a.answerCount||a.title.localeCompare(b.title));
 return {...definition,slug,answers,start,path,cards:topicCards,sources:relatedSources};
}

export function buildSourceRecords(nodes,sources,cards){
 const published=nodes.filter(node=>node.status==='published');
 return sources.filter(source=>source.rights_status==='approved').map(source=>{
  const answers=published.filter(answer=>(answer.source_ids||(answer.claims||[]).map(claim=>claim.source_id)).includes(source.id));
  const claims=answers.flatMap(answer=>(answer.claims||[]).filter(claim=>claim.source_id===source.id).map(claim=>({...claim,answerSlug:answer.slug,answerTitle:answer.title,topic:answer.topic})));
  const topics=[...new Set(answers.map(answer=>answer.topic))];
  const relatedCards=cards.filter(card=>card.source_id===source.id&&card.related_ids.some(id=>answers.some(answer=>answer.slug===id)));
  return {...source,answers,claims,topics,cards:relatedCards};
 }).sort((a,b)=>b.answers.length-a.answers.length||a.title.localeCompare(b.title));
}

export function buildSourceRecord(id,nodes,sources,cards){return buildSourceRecords(nodes,sources,cards).find(source=>source.id===id)||null;}
