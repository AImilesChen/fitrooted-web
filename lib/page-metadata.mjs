import {knowledgeNodes} from './editorial-content.mjs';
import {routeMap,canonical} from './routes.mjs';
import {recipes} from './wellness-meals.mjs';
import {solarTerms} from './solar-terms.mjs';
import termVisuals from './solar-term-visuals.json' with {type:'json'};
import {isIndexablePublicPage} from './seo-publication.mjs';

const titles={
 '/knowledge':'Fitness Knowledge Library for Beginners',
 '/knowledge/fat-loss':'Fat Loss Questions and Practical Answers',
 '/knowledge/strength-training':'Strength Training for Beginners',
 '/knowledge/nutrition':'Everyday Nutrition Questions',
 '/knowledge/recovery':'Habits, Recovery and Restarting Exercise',
 '/knowledge/chinese-wellness':'Chinese Wellness: Movement, Food and Seasons',
 '/knowledge/chinese-wellness/movement':'Gentle Movement, Qigong and Tai Chi',
 '/knowledge/chinese-wellness/routines':'Daily Chinese Wellness Routines',
 '/knowledge/chinese-wellness/recipes':'Chinese Home-Cooking Recipes',
 '/knowledge/chinese-wellness/solar-terms':'The 24 Solar Terms and Seasonal Living',
 '/methodology':'How FitRooted Checks Its Answers',
 '/about':'About FitRooted',
};
const descriptions={
 '/pricing':'Compare FitRooted Membership: full Knowledge, AI Coach, one free Weekly AI Review and five general trial tasks. Digital Kits are sold separately.',
 '/ai':'Search checked FitRooted Knowledge first, inspect its sources and ask the Knowledge Coach a supported follow-up when you need to go further.',
 '/guides':'Explore FitRooted digital Kits with real page previews, exact file lists and private delivery. One-time purchase, separate from AI membership.',
 '/guides/fat-loss-starter-kit':'Preview the complete Fat Loss Starter Kit: seven PDFs, an editable tracker, real page samples and private delivery through My library.',
 '/guides/beginner-strength-kit':'Preview the complete Beginner Strength Kit: learning routes, workbook, logs, printable tools and an editable tracker.',
 '/guides/consistency-restart-kit':'Preview the complete Consistency & Restart Kit: barrier tools, restart scenarios, reviews and an editable tracker.',
 '/guides/planning-progress-kit':'Preview the complete 12-Week Planning & Progress Kit: planners, activity logs, reviews and an editable tracker.',
 '/guides/24-solar-terms-kit':'Preview A Year with the 24 Solar Terms: 24 illustrated chapters and recipes, print and mobile books, observation booklet and verified 2026 calendar. Private downloads after checkout.',
 '/knowledge':'Find free answers about starting fitness, training twice a week, home equipment, restarting and combining strength with cardio.',
 '/knowledge/fat-loss':'Find source-checked answers about exercise, food and realistic expectations when fat loss is your goal.',
 '/knowledge/strength-training':'Understand beginner strength training, equipment choices, weekly schedules and how to build gradually.',
 '/knowledge/nutrition':'Find practical answers about everyday meals, food labels and getting active without rigid food rules.',
 '/knowledge/recovery':'Explore manageable routines, movement breaks and ways to restart after a busy week or a break.',
 '/knowledge/chinese-wellness':'Explore Chinese wellness through gentle movement, home cooking, daily routines and the 24 solar terms.',
 '/knowledge/chinese-wellness/movement':'Explore attributed qigong, Baduanjin and tai chi lessons with English study notes and clear practice limits.',
 '/knowledge/chinese-wellness/routines':'Explore simple morning, daytime and evening routines drawn from the Chinese wellness collection.',
 '/knowledge/chinese-wellness/recipes':'Browse current Chinese home-cooking recipes by ingredient and dish, with quantities and clear cooking steps.',
 '/knowledge/chinese-wellness/solar-terms':'Explore all 24 solar terms, their seasonal meaning, cultural context, food traditions and practical observations.',
 '/methodology':'See how FitRooted checks published fitness answers, separates source support from practical examples and handles corrections.',
 '/about':'Learn about FitRooted, an English fitness knowledge project for adults beginning or returning to training.',
};

export function pageMetadata(path,editorial){
 const article=(editorial?.knowledgeNodes||knowledgeNodes).find(node=>path==='/answers/'+node.slug);
 const source=editorial?.sources?.find(item=>path==='/sources/'+item.id);
 const recipe=recipes.find(item=>path==='/knowledge/chinese-wellness/recipes/'+item.id);
 const term=solarTerms.find(item=>path==='/knowledge/chinese-wellness/solar-terms/'+item.id);
 const unavailable=editorial&&(path.startsWith('/answers/')&&!article||path.startsWith('/sources/')&&!source);
 const title=article?.title||(recipe?`${recipe.title} — Recipe`:null)||(term?`${term.english} (${term.pinyin}) — 24 Solar Terms`:null)||source?.title||(unavailable?'Content unavailable':titles[path]||routeMap.get(path))||'Page not found';
 const description=article?.description||(recipe?`Make ${recipe.title} with measured ingredients, clear cooking steps, a time estimate and practical food-safety notes.`:null)||(term?`Explore ${term.english} (${term.pinyin}): its meaning, seasonal observations, food traditions and cultural context.`:null)||(source?`${source.title}, by ${source.author}. See the specific source sections used by FitRooted.`:null)||(unavailable?'This content is unavailable while its publication or sources are being checked.':descriptions[path])||(path.startsWith('/knowledge/chinese-wellness/movement')?`${title}: explore attributed teaching videos, English study notes and a clear lesson sequence.`:null)||`Explore ${title} at FitRooted.`;
 const image=recipe?.image?{url:`/images/wellness/${recipe.image}.webp`,width:1536,height:1024,alt:recipe.title}:term?{url:termVisuals.find(item=>item.termId===term.id)?.scene||'/assets/hero-training.png',width:1500,height:1000,alt:term.english}:{url:'/assets/hero-training.png',width:1721,height:914,alt:'Two women training in a bright gym'};
 const index=isIndexablePublicPage(path,editorial);
 return {title,description,alternates:{canonical:canonical(path)},robots:{index,follow:true},openGraph:{title:`${title} | FitRooted`,description,url:canonical(path),siteName:'FitRooted',type:'website',images:[image]},twitter:{card:'summary_large_image',title:`${title} | FitRooted`,description,images:[image.url]}};
}
