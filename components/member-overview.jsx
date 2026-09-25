'use client';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight,BookOpen,CalendarCheck,ChartLineUp,ChatCircleDots,ClipboardText,Compass,FolderOpen,Path,PersonSimpleWalk,Sparkle} from '@phosphor-icons/react';
import {buildMemberOverview} from '../lib/member-overview.mjs';

const icons={reading:BookOpen,plan:CalendarCheck,review:ChartLineUp,activity:ClipboardText,conversation:ChatCircleDots,start:Compass,kit:FolderOpen,saved:FolderOpen,library:FolderOpen};
const loopSteps=[
 {label:'PLAN',title:'Plan your week',text:'Choose available days, realistic time and a shorter backup option.',href:'/app/progress?tab=plan',action:'Open Plan',Icon:CalendarCheck},
 {label:'DO',title:'Do what fits',text:'Use the main plan when it fits, or choose the backup action on a busy day.',href:'/app/progress?tab=plan',action:'See my plan',Icon:PersonSimpleWalk},
 {label:'RECORD',title:'Record what happened',text:'Save the activity and minutes you actually completed. It takes less than a minute.',href:'/app/progress?tab=activity',action:'Add activity',Icon:ClipboardText},
 {label:'REVIEW',title:'Review and adjust',text:'Compare the week, understand the pattern and decide what to change next.',href:'/app/progress?tab=reviews',action:'Review week',Icon:ChartLineUp},
];

function ActionLink({item,className=''}){return <Link className={className} href={item.href}>{item.action} <ArrowRight aria-hidden="true"/></Link>;}

export default function MemberOverview({data}){
 const timeZone=data.logs?.[0]?.timezone||'UTC';
 const overview=buildMemberOverview(data,{timeZone});
 const NextIcon=icons[overview.nextStep.kind]||Compass;
 const ContinueIcon=icons[overview.continuation.kind]||FolderOpen;
 const weekAction=overview.week.recorded?{href:'/app/progress?tab=reviews',label:'Review this week'}:{href:'/app/progress?tab=activity',label:'Record an activity'};
 return <div className="member-overview overview-dashboard">
  <header className="overview-heading">
   <span className="eyebrow">{overview.isNew?'WELCOME TO FITROOTED':'MY FITROOTED'}</span>
   <h1>Your week, made easier to act on.</h1>
   <p>Plan what fits your life, record what happened and use your week to decide what comes next.</p>
  </header>

  <section className="overview-hero" aria-labelledby="overview-next-title">
   <div className="overview-next">
    <NextIcon size={42} weight="duotone" aria-hidden="true"/>
    <span className="eyebrow">{overview.nextStep.eyebrow}</span>
    <h2 id="overview-next-title">{overview.nextStep.title}</h2>
    <p>{overview.nextStep.detail}</p>
    <ActionLink item={overview.nextStep} className="button"/>
   </div>
   <figure className="overview-hero-visual">
    <Image src="/images/knowledge/case-busy-week.webp" alt="A person moves from a busy schedule to a manageable home activity and records the next plan" width={1200} height={600} sizes="(max-width: 900px) 100vw, 42vw" priority unoptimized/>
    <figcaption>Start with real life. Try what fits. Record enough to make the next week easier.</figcaption>
   </figure>
  </section>

  <section className="overview-loop" aria-labelledby="overview-loop-title">
   <header><span className="eyebrow">HOW MY FITROOTED WORKS</span><h2 id="overview-loop-title">One useful loop, not another perfect programme.</h2><p>Each step gives the next one better information. You can begin anywhere and return when your week changes.</p></header>
   <div className="overview-loop-grid">{loopSteps.map(({label,title,text,href,action,Icon})=><article key={label}><div><span>{label}</span><Icon size={34} weight="duotone" aria-hidden="true"/></div><h3>{title}</h3><p>{text}</p><Link href={href}>{action} <ArrowRight aria-hidden="true"/></Link></article>)}</div>
  </section>

  <section className="overview-weekly" aria-label="This week's progress and review">
   <article className="overview-week-summary">
    <span className="eyebrow">THIS WEEK</span>
    <div className="overview-week-title"><div><h2>Your plan and records</h2><p>{overview.week.canReview?'You have enough recorded information for a useful first review.':overview.week.recorded?'Keep recording what actually happens. Your review will use these confirmed entries.':'Start with one real activity. Missing days remain unknown until you add a record.'}</p></div><CalendarCheck size={42} weight="duotone" aria-hidden="true"/></div>
    <dl><div><dt>Available plan days</dt><dd>{overview.week.plannedDays}</dd></div><div><dt>Activities recorded</dt><dd>{overview.week.recorded}</dd></div><div><dt>Recorded minutes</dt><dd>{overview.week.minutes}</dd></div></dl>
    <Link className="button secondary" href={weekAction.href}>{weekAction.label} <ArrowRight aria-hidden="true"/></Link>
   </article>
   <article className="overview-ai-review">
    <div><Sparkle size={36} weight="duotone" aria-hidden="true"/><span className="eyebrow">OPTIONAL AI WEEKLY REVIEW</span></div>
    <h2>Turn records into one practical adjustment.</h2>
    <p>AI uses the plan and confirmed activities already saved to your account. You do not enter them again.</p>
    <ul><li>What went well</li><li>What may have got in the way</li><li>One realistic option for next week</li></ul>
    <Link href="/app/progress?tab=reviews">See free and AI review options <ArrowRight aria-hidden="true"/></Link>
   </article>
  </section>

  <section className="overview-resources" aria-labelledby="overview-resources-title">
   <header><span className="eyebrow">CONTINUE WHEN IT IS USEFUL</span><h2 id="overview-resources-title">Your learning and saved work</h2></header>
   <div>
    <article className="overview-card overview-learning"><div><BookOpen size={32} weight="duotone" aria-hidden="true"/><span className="eyebrow">CONTINUE LEARNING</span></div><h3>{overview.learning.title}</h3><p>{overview.learning.detail}</p><ActionLink item={overview.learning}/>{overview.learning.path&&<div className="overview-path"><Path size={25} aria-hidden="true"/><span><strong>{overview.learning.path.label}</strong><small>{overview.learning.path.completed} of {overview.learning.path.total} topics completed</small></span><Link href={overview.learning.path.href}>Continue path</Link></div>}</article>
    <article className="overview-card overview-continue"><div><ContinueIcon size={32} weight="duotone" aria-hidden="true"/><span className="eyebrow">{overview.continuation.eyebrow}</span></div><h3>{overview.continuation.title}</h3><p>{overview.continuation.detail}</p><ActionLink item={overview.continuation}/></article>
   </div>
  </section>
 </div>;
}
