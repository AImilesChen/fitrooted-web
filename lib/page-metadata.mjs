import {knowledgeNodes} from './editorial-content.mjs';
import {routeMap,canonical} from './routes.mjs';
export function pageMetadata(path,editorial){
  const article=(editorial?.knowledgeNodes||knowledgeNodes).find(n=>path==='/answers/'+n.slug);
  const source=editorial?.sources?.find(s=>path==='/sources/'+s.id);
  const unavailable=editorial&&(path.startsWith('/answers/')&&!article||path.startsWith('/sources/')&&!source);
  const title=article?.title||source?.title||(unavailable?'Content unavailable':routeMap.get(path))||'Page not found';
  const descriptions={
    '/pricing':'Compare FitRooted Membership: full Knowledge, AI Coach, one free Weekly AI Review and five general trial tasks. Digital Kits are sold separately.',
    '/ai':'Search checked FitRooted Knowledge first, inspect its sources and ask the Knowledge Coach a supported follow-up when you need to go further.',
    '/guides':'Explore FitRooted digital Kits with real page previews, exact file lists and private delivery. One-time purchase, separate from AI membership.',
    '/guides/fat-loss-strength-starter':'Preview the 16-page Fat Loss & Strength Starter Guide and its free six-page sample. One PDF, with four-week planning sheets.',
    '/guides/fat-loss-starter-kit':'Preview the complete Fat Loss Starter Kit: seven PDFs, an editable tracker, real page samples and private delivery through My library.',
    '/guides/beginner-strength-kit':'Preview the complete Beginner Strength Kit: learning routes, workbook, logs, printable tools and an editable tracker.',
    '/guides/consistency-restart-kit':'Preview the complete Consistency & Restart Kit: barrier tools, restart scenarios, reviews and an editable tracker.',
    '/guides/planning-progress-kit':'Preview the complete 12-Week Planning & Progress Kit: planners, activity logs, reviews and an editable tracker.',
    '/guides/24-solar-terms-kit':'Preview A Year with the 24 Solar Terms: 24 illustrated chapters and recipes, print and mobile books, observation booklet and verified 2026 calendar. Private downloads after checkout.',
    '/knowledge':'Find free answers about starting fitness, training twice a week, home equipment, restarting and combining strength with cardio.',
    '/about':'Learn about FitRooted, an English fitness knowledge project for adults beginning or returning to training.',
  };
  const description=article?.description||(source?`${source.title}, by ${source.author}. See the specific source sections used by FitRooted.`:null)||(unavailable?'This content is unavailable while its publication or sources are being checked.':descriptions[path])||(path.startsWith('/knowledge/chinese-wellness/movement')?`${title}: explore attributed teaching videos, English study notes and saved learning or practice records.`:null)||`${title} at FitRooted. This pre-launch page is available for review; services and editorial content are still being prepared.`;
  return {title,description,alternates:{canonical:canonical(path)},robots:{index:false,follow:false},openGraph:{title:`${title} | FitRooted`,description,url:canonical(path),siteName:'FitRooted',type:'website',images:[{url:'/assets/hero-training.png',width:1721,height:914}]},twitter:{card:'summary_large_image',title:`${title} | FitRooted`,description,images:['/assets/hero-training.png']}};
}
