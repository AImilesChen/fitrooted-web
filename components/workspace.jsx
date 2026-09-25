"use client";
import Link from 'next/link';
import FlowPreview from './flow-preview';
import MemberOverview from './member-overview';
import {work} from '../lib/design-data';

const titles=Object.fromEntries(work);
const overviewPreview={plans:[{id:'plan-preview',template_id:'home',days:['Mon','Thu'],minutes:30}],logs:[{id:'log-preview',date:new Date().toISOString().slice(0,10),activity:'strength',minutes:21,timezone:'Europe/London'}],chats:[{id:'chat-preview',question:'I want to exercise but struggle to keep going. How can I start small?',created_at:new Date().toISOString()}],saved_knowledge:[],purchased_products:[],knowledge_plan_items:[],saved_actions:[],planning_templates:[{id:'home',name:'Home: build a repeatable routine'}],knowledge_system:{recent:[{slug:'habit-review-without-weighing',title:'How can I review my activity habits without weighing myself?',viewed_at:new Date().toISOString(),progress:{status:'in_progress'}}],paths:[{label:'Fat loss foundations',opened:3,completed:0,total:3,next_slug:'habit-review-without-weighing'}]}};
export default function Workspace({path}) {
  const mode=["chat","profile","logs","plan","reviews","downloads","billing","settings"].find(x=>path.includes(x));
  return <div className="page"><p className="notice">UI review only. Interactive samples use page-local values; services are not connected. Nothing is saved.</p><div className="workspace"><aside className="app-nav"><Link className="brand" href="/">FitRooted</Link>{work.map(([p,t])=><Link key={p} className={p===path?'active':''} href={'/preview'+p}>{t}</Link>)}</aside><section className="work-content">{path==='/app'?<MemberOverview data={overviewPreview}/>:<><Link href="/preview">All review pages</Link><span className="eyebrow">YOUR SPACE / UI REVIEW</span><h1>{titles[path]||'Conversation history'}</h1>
  {mode?<FlowPreview key={path} mode={mode}/>:null}</>}
  </section></div></div>;
}
