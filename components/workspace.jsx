"use client";
import Link from 'next/link';
import FlowPreview from './flow-preview';
import {work} from '../lib/design-data';

const titles=Object.fromEntries(work);
export default function Workspace({path}) {
  const mode=["chat","profile","logs","plan","reviews","downloads","billing","settings"].find(x=>path.includes(x));
  return <div className="page"><p className="notice">UI review only. Interactive samples use page-local values; services are not connected. Nothing is saved.</p><div className="workspace"><aside className="app-nav"><Link className="brand" href="/">FitRooted</Link>{work.map(([p,t])=><Link key={p} className={p===path?'active':''} href={'/preview'+p}>{t}</Link>)}</aside><section className="work-content"><Link href="/preview">All review pages</Link><span className="eyebrow">YOUR SPACE / UI REVIEW</span><h1>{titles[path]||'Conversation history'}</h1>
  {mode?<FlowPreview key={path} mode={mode}/>: <><div className="dashboard"><div><h2>Start with a question</h2><p>Small steps, with room for real life.</p><Link className="button" href="/preview/app/chat">Explore conversation layout</Link></div></div><div className="two-col"><div className="panel"><h2>Your plan</h2><p>No confirmed plan yet.</p></div><div className="panel"><h2>Your records</h2><p>No saved records yet.</p></div></div></>}
  </section></div></div>;
}
