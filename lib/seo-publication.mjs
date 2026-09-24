import {routeMap,canonical} from './routes.mjs';
import {catalogRecipes} from './wellness-meals.mjs';

const publicHubs=new Set([
 '/', '/knowledge', '/knowledge/fat-loss', '/knowledge/strength-training',
 '/knowledge/nutrition', '/knowledge/recovery', '/knowledge/chinese-wellness',
 '/knowledge/chinese-wellness/movement', '/knowledge/chinese-wellness/routines',
 '/knowledge/chinese-wellness/recipes', '/knowledge/chinese-wellness/solar-terms',
 '/about', '/methodology',
]);
const currentRecipePaths=new Set(catalogRecipes.map(recipe=>'/knowledge/chinese-wellness/recipes/'+recipe.id));
const movementPrefix='/knowledge/chinese-wellness/movement/';
const termPrefix='/knowledge/chinese-wellness/solar-terms/';
const answerPrefix='/answers/';

export function isIndexablePublicPage(path,editorial){
 if(path.startsWith(answerPrefix)){
  const article=editorial?.knowledgeNodes?.find(node=>path===answerPrefix+node.slug);
  return article?.publication_ready===true&&article.access_tier==='public'&&article.access_state==='full';
 }
 if(!routeMap.has(path))return false;
 return publicHubs.has(path)||currentRecipePaths.has(path)||path.startsWith(movementPrefix)||path.startsWith(termPrefix);
}

export function indexablePublicUrls(editorial){
 const paths=[...routeMap.keys()].filter(path=>isIndexablePublicPage(path,editorial));
 for(const article of editorial?.knowledgeNodes||[]){
  const path=answerPrefix+article.slug;
  if(isIndexablePublicPage(path,editorial))paths.push(path);
 }
 return [...new Set(paths)].sort().map(path=>{
  const article=editorial?.knowledgeNodes?.find(node=>path===answerPrefix+node.slug);
  const published=article?.published_at&&Date.parse(article.published_at);
  return {url:canonical(path),...(Number.isFinite(published)?{lastModified:new Date(published)}:{})};
 });
}
