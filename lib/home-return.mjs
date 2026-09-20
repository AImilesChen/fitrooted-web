import {publicationIssues} from './content-gate.mjs';
import {DomainError} from './member-domain.mjs';

const time=value=>Number.isFinite(Date.parse(value))?Date.parse(value):0;
const compact=(value,max=72)=>{
 const text=String(value||'').trim();
 return text.length<=max?text:text.slice(0,max-1).trimEnd()+'…';
};
const availableArticle=(slug,nodes,sources,now)=>{
 const article=nodes.find(node=>node.slug===slug);
 return article&&!publicationIssues(article,sources,now).length?article:null;
};

export async function recordArticleRead(db,userId,slug,knowledgeNodes,sources,now=new Date()){
 if(typeof userId!=='string'||!userId||typeof slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new DomainError('INVALID_ARTICLE','Choose a published answer.',400);
 const article=availableArticle(slug,knowledgeNodes,sources,now);
 if(!article)throw new DomainError('ANSWER_UNAVAILABLE','This answer is no longer available.',409);
 const updatedAt=now.toISOString();
 await db.prepare(`INSERT INTO user_reading_history(user_id,article_slug,updated_at) VALUES(?,?,?)
  ON CONFLICT(user_id,article_slug) DO UPDATE SET updated_at=excluded.updated_at`).bind(userId,slug,updatedAt).run();
 await db.prepare(`DELETE FROM user_reading_history WHERE user_id=? AND article_slug NOT IN
  (SELECT article_slug FROM user_reading_history WHERE user_id=? ORDER BY updated_at DESC,article_slug LIMIT 50)`).bind(userId,userId).run();
 return {saved:true,article_slug:slug,updated_at:updatedAt};
}

export function selectHomeReturn({reads=[],savedActions=[],conversations=[],knowledgeNodes=[],sources=[]},now=new Date()){
 const items=[];
 const orderedReads=[...reads].sort((a,b)=>time(b.updated_at)-time(a.updated_at)||String(a.article_slug).localeCompare(String(b.article_slug)));
 for(const row of orderedReads){
  const article=availableArticle(row.article_slug,knowledgeNodes,sources,now);
  if(!article)continue;
  items.push({id:'last-read',kind:'reading',label:'LAST READ',title:article.title,detail:'Continue with the published answer and its checked sources.',href:`/answers/${article.slug}`});
  break;
 }
 if(savedActions.length)items.push({id:'saved-answers',kind:'saved',label:'SAVED',title:`${savedActions.length} saved ${savedActions.length===1?'question':'questions'}`,detail:'Your saved AI answers are available in My Space.',href:'/app/chat'});
 const conversation=[...conversations].sort((a,b)=>time(b.created_at)-time(a.created_at)||String(a.id||'').localeCompare(String(b.id||'')))[0];
 if(conversation)items.push({id:'last-conversation',kind:'conversation',label:'AI CONVERSATION',title:compact(conversation.question),detail:'Continue your latest conversation in My Space.',href:'/app/chat'});
 return items.length?{items}:null;
}
