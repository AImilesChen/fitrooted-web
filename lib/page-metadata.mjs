import {knowledgeNodes} from './editorial-content.mjs';
import {routeMap,canonical} from './routes.mjs';
export function pageMetadata(path){
  const title=routeMap.get(path)||'Page not found';
  const descriptions={
    '/pricing':'Explore planned FitRooted pricing: standalone PDF guides and a separate monthly AI membership. Purchases are not open yet.',
    '/ai':'Explore the planned FitRooted AI assistant for fitness questions, confirmed context and source-backed explanations. Service not yet open.',
    '/guides':'Preview the upcoming FitRooted guides for fat loss and strength training. Finished PDFs are not available yet.',
    '/guides/fat-loss-strength-starter':'Explore the planned Fat Loss & Strength Starter Guide, including its proposed structure and recording sheets.',
    '/knowledge':'Find free answers about starting fitness, training twice a week, home equipment, restarting and combining strength with cardio.',
    '/about':'Learn about FitRooted, an English fitness knowledge project for adults beginning or returning to training.',
  };
  const description=knowledgeNodes.find(n=>path==='/answers/'+n.slug)?.description||descriptions[path]||`${title} at FitRooted. This pre-launch page is available for review; services and editorial content are still being prepared.`;
  return {title,description,alternates:{canonical:canonical(path)},robots:{index:false,follow:false},openGraph:{title:`${title} | FitRooted`,description,url:canonical(path),siteName:'FitRooted',type:'website',images:[{url:'/assets/hero-training.png',width:1721,height:914}]},twitter:{card:'summary_large_image',title:`${title} | FitRooted`,description,images:['/assets/hero-training.png']}};
}
