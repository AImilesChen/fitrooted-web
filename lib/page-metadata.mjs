import {knowledgeNodes} from './editorial-content.mjs';
import {routeMap,canonical} from './routes.mjs';
export function pageMetadata(path,editorial){
  const article=(editorial?.knowledgeNodes||knowledgeNodes).find(n=>path==='/answers/'+n.slug);
  const source=editorial?.sources?.find(s=>path==='/sources/'+s.id);
  const unavailable=editorial&&(path.startsWith('/answers/')&&!article||path.startsWith('/sources/')&&!source);
  const title=article?.title||source?.title||(unavailable?'Content unavailable':routeMap.get(path))||'Page not found';
  const descriptions={
    '/pricing':'Compare planned FitRooted AI memberships: Standard and Plus, with a five-task free trial. Digital guides are sold separately. Purchases are not open yet.',
    '/ai':'Explore the planned FitRooted AI assistant for fitness questions, confirmed context and source-backed explanations. Service not yet open.',
    '/guides':'Explore the FitRooted Fat Loss Starter Kit, its eight-file contents, real page previews and free starter pack. One-time purchase, separate from AI membership.',
    '/guides/fat-loss-strength-starter':'Preview the 16-page Fat Loss & Strength Starter Guide and its free six-page sample. One PDF, with four-week planning sheets.',
    '/guides/fat-loss-starter-kit':'Preview the complete Fat Loss Starter Kit: seven PDFs, an editable tracker, real page samples and private delivery through My library.',
    '/knowledge':'Find free answers about starting fitness, training twice a week, home equipment, restarting and combining strength with cardio.',
    '/about':'Learn about FitRooted, an English fitness knowledge project for adults beginning or returning to training.',
  };
  const description=article?.description||(source?`${source.title}, by ${source.author}. See the specific source sections used by FitRooted.`:null)||(unavailable?'This content is unavailable while its publication or sources are being checked.':descriptions[path])||(path.startsWith('/knowledge/chinese-wellness/movement')?`${title}: explore attributed teaching videos, English study notes and saved learning or practice records.`:null)||`${title} at FitRooted. This pre-launch page is available for review; services and editorial content are still being prepared.`;
  return {title,description,alternates:{canonical:canonical(path)},robots:{index:false,follow:false},openGraph:{title:`${title} | FitRooted`,description,url:canonical(path),siteName:'FitRooted',type:'website',images:[{url:'/assets/hero-training.png',width:1721,height:914}]},twitter:{card:'summary_large_image',title:`${title} | FitRooted`,description,images:['/assets/hero-training.png']}};
}
