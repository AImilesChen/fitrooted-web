import Link from 'next/link';
import {catalogProduct,freeStarterPack,publicProducts} from '../lib/commerce-catalog.mjs';
import {PdfCommerce} from './pdf-commerce';
import {ProductFilePreviewGallery} from './product-file-preview-gallery';
import {featuredPreviewFileIds,previewsForProduct} from '../lib/guide-preview-files.mjs';
import './guide-store.css';
import './guide-store-refresh.css';

const strengthSample={
 hero:{
  learn:'/images/shop/beginner-strength-kit/sample/movement-categories.webp',
  plan:'/images/shop/beginner-strength-kit/sample/worked-week.webp'
 },
 previews:[
  {kind:'start',label:'START',image:'/images/shop/beginner-strength-kit/sample/system-map.webp',alt:'Map showing which Beginner Strength Kit file to use for each decision',title:'See how the files work together',caption:'Choose the guide, workbook or working sheet for the decision in front of you.',file:'Start Here',format:'PDF',pages:'Page 2 of 5'},
  {kind:'learn',label:'LEARN',image:'/images/shop/beginner-strength-kit/sample/movement-categories.webp',alt:'Five strength learning categories with short explanations',title:'Learn five movement categories',caption:'Use squat, hinge, push, pull and carry as question prompts before building a routine.',file:'Core Guide',format:'PDF',pages:'Page 5 of 18'},
  {kind:'compare',label:'WRITE',images:[{src:'/images/shop/beginner-strength-kit/sample/workbook-guided.webp',alt:'Worked example page with a realistic home learning scenario',badge:'GUIDED EXAMPLE'},{src:'/images/shop/beginner-strength-kit/sample/workbook-blank.webp',alt:'Blank starting structure page ready for the reader to complete',badge:'YOUR BLANK PAGE'}],title:'Use an example, then make it yours',caption:'Read a worked home-training example, then write one setting, movement, backup and review date.',file:'Starter Workbook',format:'PDF',pages:'Pages 2 and 10 of 10'},
  {kind:'decide',label:'CHOOSE',image:'/images/shop/beginner-strength-kit/sample/equipment-decision.webp',alt:'Equipment decision worksheet with question, answer and next action columns',title:'Decide before buying equipment',caption:'Compare the task, setup, storage and instruction needed before choosing a tool.',file:'Equipment Starter Sheets',format:'PDF',pages:'Page 4 of 4'},
  {kind:'plan',label:'PLAN + RECORD',image:'/images/shop/beginner-strength-kit/sample/worked-week.webp',alt:'Completed weekly example separating plan, backup and actual record',title:'Keep the plan and actual record separate',caption:'See a completed week with a main appointment, smaller backup and honest activity record.',file:'Weekly Planner',format:'PDF',pages:'Page 2 of 7'},
  {kind:'review',label:'REVIEW',image:'/images/shop/beginner-strength-kit/sample/progress-review.webp',alt:'Four-week strength review with familiarity, appointments and technique questions',title:'Review more than load',caption:'Check familiarity, completed appointments and open technique questions before changing the next week.',file:'Progress Review',format:'PDF',pages:'Page 2 of 4'}
 ]
};
const productSamples={
 'fat-loss-starter-kit':{
  variant:'fat-loss',
  hero:[
   {image:'/images/shop/fat-loss-starter-kit/sample/core-question.webp',label:'UNDERSTAND',alt:'Core Guide page separating the question from the weight record'},
   {image:'/images/shop/fat-loss-starter-kit/sample/decision-route.webp',label:'CHOOSE',alt:'Decision table for choosing a useful starting point'},
   {image:'/images/shop/fat-loss-starter-kit/sample/worked-week.webp',label:'APPLY',alt:'Completed example week with main and backup opportunities'}
  ],
  eyebrow:'FROM QUESTION TO REVIEW · REAL PAGES',heading:'Follow the decisions, not a promise',intro:'These pages show how the Kit separates understanding, choosing, planning and reviewing. Open any page for a high-resolution view.',
  previews:[
   {kind:'understand',label:'UNDERSTAND',image:'/images/shop/fat-loss-starter-kit/sample/core-question.webp',alt:'Core Guide page explaining better questions and the limits of a weight record',title:'Begin with a better question',caption:'Separate weight change, activity, meals and consistency before choosing what to work on.',file:'Core Guide',format:'PDF',pages:'Page 5 of 24'},
   {kind:'decide',label:'CHOOSE',image:'/images/shop/fat-loss-starter-kit/sample/decision-route.webp',alt:'Decision table matching common uncertainties to a first output',title:'Choose the decision in front of you',caption:'Start with the uncertainty that blocks the next useful step instead of opening every tool.',file:'Core Guide',format:'PDF',pages:'Page 20 of 24'},
   {kind:'start',label:'20-MINUTE START',image:'/images/shop/fat-loss-starter-kit/sample/first-session.webp',alt:'Bounded first session split into reading choosing and writing',title:'Finish one useful first session',caption:'Read the scope, choose one route and write one answer in a defined twenty-minute sequence.',file:'Start Here',format:'PDF',pages:'Page 3 of 6'},
   {kind:'plan',label:'PLAN',image:'/images/shop/fat-loss-starter-kit/sample/worked-week.webp',alt:'Filled weekly planner example with available time strength walking and backup',title:'See one complete example week',caption:'Replace every field with current information while keeping main and backup opportunities separate.',file:'Weekly Planner',format:'PDF',pages:'Page 1 of 4'},
   {kind:'learn',label:'CHECK AN ANSWER',image:'/images/shop/fat-loss-starter-kit/sample/knowledge-questions.webp',alt:'Fat loss knowledge map with questions reasons and linked answers',title:'Open the answer that matches the question',caption:'Use the Knowledge Map to move from a specific question to a checked FitRooted answer.',file:'Knowledge Map',format:'PDF',pages:'Page 2 of 6'},
   {kind:'review',label:'WEEK 4',image:'/images/shop/fat-loss-starter-kit/sample/week-four-checkpoint.webp',alt:'Week four checkpoint with evidence-based review questions',title:'Pause before adding more',caption:'Compare four weeks, keep missing information unknown and change only what the records support.',file:'12-Week Tracker',format:'PDF',pages:'Page 7 of 17'}
  ]
 },
 'consistency-restart-kit':{
  variant:'restart',
  hero:[
   {image:'/images/shop/consistency-restart-kit/sample/barrier-categories.webp',label:'1 · NAME THE BARRIER',alt:'Five barrier categories used to describe an interruption'},
   {image:'/images/shop/consistency-restart-kit/sample/late-meeting-case.webp',label:'2 · READ THE EVENT',alt:'Worked late meeting case separating event evidence and decision'},
   {image:'/images/shop/consistency-restart-kit/sample/backup-table.webp',label:'3 · CHOOSE A RESPONSE',alt:'Backup decision table matching barriers with possible responses'}
  ],
  eyebrow:'INTERRUPTION → RESPONSE → RESTART',heading:'See how a real interruption becomes a decision',intro:'This Kit is organised around events and responses. The preview follows one barrier from description to backup, restart and review.',
  previews:[
   {kind:'diagnose',label:'DIAGNOSE',image:'/images/shop/consistency-restart-kit/sample/barrier-categories.webp',alt:'Five barrier categories including time access clarity confidence and capacity',title:'Name what actually interrupted the plan',caption:'Choose the category that explains the event most directly without turning consistency into a character judgement.',file:'Core Guide',format:'PDF',pages:'Page 4 of 16'},
   {kind:'scenario',label:'REAL CASE',feature:true,image:'/images/shop/consistency-restart-kit/sample/late-meeting-case.webp',alt:'Worked late meeting case with plan event backup and review decision',title:'Follow a late meeting through the whole decision',caption:'See how lost travel time leads to a prepared home option and a dated review rather than a vague promise.',file:'Restart Scenario Playbook',format:'PDF',pages:'Page 4 of 11'},
   {kind:'adapt',label:'BUILD A BACKUP',image:'/images/shop/consistency-restart-kit/sample/backup-table.webp',alt:'Backup decision table with barrier response and chosen response columns',title:'Match the backup to the barrier',caption:'Compare time, access, clarity and confidence responses before writing the option you will use.',file:'Main Plan, Backup and Busy Week Pack',format:'PDF',pages:'Page 3 of 6'},
   {kind:'restart',label:'RESTART SMALLER',image:'/images/shop/consistency-restart-kit/sample/smaller-start.webp',alt:'Restart worksheet for choosing a smaller first action',title:'Choose what fits now',caption:'Name the first action, why it fits and what you are deliberately not adding yet.',file:'Restart Workbook',format:'PDF',pages:'Page 4 of 8'},
   {kind:'observe',label:'OBSERVE',image:'/images/shop/consistency-restart-kit/sample/worked-week.webp',alt:'Worked consistency week showing planned actual barrier and decision',title:'Record the week without scoring it',caption:'Keep planned actions, actual records, barriers and the next decision in separate columns.',file:'Weekly Reflection and Consistency Tracker',format:'PDF',pages:'Page 2 of 15'},
   {kind:'review',label:'FOUR-WEEK DECISION',image:'/images/shop/consistency-restart-kit/sample/four-week-decision.webp',alt:'Four-week decision page for changes helpful changes unresolved barriers and next decision',title:'Change one variable at a time',caption:'Review what helped, what did not solve the barrier and what still remains unknown.',file:'Four-Week Decision Log',format:'PDF',pages:'Page 6 of 6'}
  ]
 },
 'planning-progress-kit':{
  variant:'planning',
  hero:[
   {image:'/images/shop/planning-progress-kit/sample/twelve-week-map.webp',label:'12-WEEK MAP',alt:'Twelve-week overview with focus constraints and checkpoints'},
   {image:'/images/shop/planning-progress-kit/sample/plan-vs-record.webp',label:'PLAN ≠ RECORD',alt:'Worked week comparing intended activity with actual records'},
   {image:'/images/shop/planning-progress-kit/sample/week-twelve-review.webp',label:'WEEK 12 REVIEW',alt:'Twelve-week review with patterns unknowns and next decision'}
  ],
  eyebrow:'MAP · RECORD · REVIEW',heading:'Inspect the system across all twelve weeks',intro:'The preview starts with the whole period, then shows where weekly plans, actual records and checkpoint decisions live.',
  previews:[
   {kind:'map',label:'MAP 12 WEEKS',image:'/images/shop/planning-progress-kit/sample/twelve-week-map.webp',alt:'Twelve-week planning map divided into three four-week periods',title:'See the period before filling every week',caption:'Map a main focus, known constraint and checkpoint for weeks 1–4, 5–8 and 9–12.',file:'12-Week Overview',format:'PDF',pages:'Page 2 of 4'},
   {kind:'setup',label:'SET UP',image:'/images/shop/planning-progress-kit/sample/choose-system.webp',alt:'Comparison of print spreadsheet and hybrid record systems',title:'Choose one source of truth',caption:'Decide whether final records will live on paper, in the spreadsheet or in a clearly defined hybrid system.',file:'Planning and Review Guide',format:'PDF',pages:'Page 3 of 9'},
   {kind:'compare',label:'PLAN VS RECORD',feature:true,image:'/images/shop/planning-progress-kit/sample/plan-vs-record.webp',alt:'Worked week separating planned activity actual record supported interpretation and decision',title:'Keep intention and completion separate',caption:'Compare the plan with the actual record, then state only what the available data supports.',file:'Planning and Review Guide',format:'PDF',pages:'Page 4 of 9'},
   {kind:'plan',label:'WEEKLY PLAN',image:'/images/shop/planning-progress-kit/sample/worked-week.webp',alt:'Worked weekly planner with intended action backup and actual columns',title:'Plan with a backup already visible',caption:'See a filled week where backup and reschedule rules exist before the week changes.',file:'Weekly Planner',format:'PDF',pages:'Page 2 of 14'},
   {kind:'record',label:'STRENGTH RECORD',image:'/images/shop/planning-progress-kit/sample/strength-log.webp',alt:'Blank strength log with sets reps external load and unit fields',title:'Record only explicit values',caption:'Keep movement, sets, reps, external load and unit in distinct fields; leave unknown values blank.',file:'Activity and Strength Log',format:'PDF',pages:'Page 3 of 8'},
   {kind:'review',label:'WEEK 12',image:'/images/shop/planning-progress-kit/sample/week-twelve-review.webp',alt:'Week twelve review for plan differences patterns unanswered questions and next decision',title:'End with a supported next decision',caption:'Compare plans and records, name a useful pattern and keep questions the data cannot answer visible.',file:'Weekly and Monthly Review Book',format:'PDF',pages:'Page 10 of 10'}
  ]
 }
 ,
 '24-solar-terms-kit':{
  variant:'solar',
  hero:[
   {image:'/images/shop/24-solar-terms-kit/sample/print-3.jpg',alt:'Start of Spring opening page from the finished solar-term book'},
   {image:'/images/shop/24-solar-terms-kit/sample/print-18.jpg',alt:'Qingtuan recipe page from the finished book'},
   {image:'/images/shop/24-solar-terms-kit/sample/observation-3.jpg',alt:'Printable observation page from the included booklet'},
  ],
  previews:[],
 }
};
const detailHeroSamples={
 'fat-loss-starter-kit':{image:'/images/shop/fat-loss-starter-kit/sample/core-question.webp',alt:'Core Guide page separating the starting question from the weight record',heading:'Start with a better question',source:'Core Guide · page 5 of 24',tone:'fat'},
 'beginner-strength-kit':{image:'/images/shop/beginner-strength-kit/sample/movement-categories.webp',alt:'Core Guide page introducing five strength movement categories',heading:'Learn the movement categories',source:'Core Guide · page 5 of 18',tone:'strength'},
 'consistency-restart-kit':{image:'/images/shop/consistency-restart-kit/sample/late-meeting-case.webp',alt:'Restart Scenario Playbook page following a late meeting through plan, event, backup and review',heading:'Follow a real interruption',source:'Restart Scenario Playbook · page 4 of 11',tone:'restart'},
 'planning-progress-kit':{image:'/images/shop/planning-progress-kit/sample/twelve-week-map.webp',alt:'12-Week Overview page mapping three four-week periods and their checkpoints',heading:'See the twelve-week structure',source:'12-Week Overview · page 2 of 4',tone:'planning'},
 '24-solar-terms-kit':{image:'/images/shop/24-solar-terms-kit/sample/print-18.jpg',alt:'Qingtuan with red-bean filling recipe page from the final print book',heading:'Inspect a complete real recipe',source:'Main Book · Print Edition · page 18 of 77',tone:'solar'},
};
const outcomes={
 'fat-loss-starter-kit':[['Understand first','Separate fat-loss questions, activity choices, everyday food structure and realistic expectations using named public sources.'],['Build your own structure','Choose a main option, a smaller backup and a review question without turning examples into prescriptions.'],['Review real records','Use printable and digital trackers to record what happened, what got in the way and what to change next.']],
 'beginner-strength-kit':[['Choose where to begin','Compare home, gym and equipment routes before committing to a routine.'],['Learn movement categories','Use squat, hinge, push, pull and carry as clear learning labels with technique questions to take forward.'],['Review early practice','Record instruction, confidence and progress without treating heavier weight as the only useful outcome.']],
 'consistency-restart-kit':[['Name the real barrier','Separate time, access, confidence and recovery barriers before choosing a response.'],['Build a workable backup','Create a smaller useful option for busy weeks without framing it as punishment or failure.'],['Restart with evidence','Use scenarios and weekly records to change one part of the plan after a break.']],
 'planning-progress-kit':[['Plan a real week','Place intended activity into available time and define a backup before the week begins.'],['Keep records honest','Separate planned actions, completed activity and missing data in printable and digital logs.'],['Review one change','Use weekly and monthly checkpoints to decide what to keep, simplify or reschedule.']]
 ,'24-solar-terms-kit':[['Read all 24 terms','Use illustrated chapters to understand each name, its regional context and the limits of local weather assumptions.'],['Cook with context','Explore 24 distinct modern recipes while keeping documented food customs separate from adaptations.'],['Observe your own place','Use the printable booklet and the separately verified 2026 calendar to record local conditions without inventing a tradition.']]
};
const paidProducts=publicProducts().filter(product=>product.amountCents>0);
const money=product=>new Intl.NumberFormat('en-US',{style:'currency',currency:product.currency.toUpperCase()}).format(product.amountCents/100);
const stats=product=>({pdfs:product.files.filter(file=>file.format==='PDF').length,pages:product.files.reduce((sum,file)=>sum+(file.pages||0),0),sheets:product.files.filter(file=>file.format==='XLSX').length});

export function GuideStore({path='/guides'}){
 const slug=path==='/guides'?null:path.split('/').filter(Boolean).pop(),product=slug?catalogProduct(slug):null;
 return <section className="guide-store">
  <div className="store-nav"><Link href={product?'/guides':'/knowledge'}>{product?'← All digital products':'← Free knowledge library'}</Link><Link href="/app/library?tab=kits">My library →</Link></div>
  {!slug?<StoreHome/>:product&&paidProducts.some(item=>item.id===product.id)?<ProductDetail product={product}/>:<UnavailableProduct/>}
 </section>;
}

function StoreHome(){return <><header className="store-heading"><span className="eyebrow">DIGITAL KITS · ONE-TIME PURCHASES</span><h1>Practical files you can inspect before choosing.</h1><p>See the exact files and real interior pages for every product. Stripe remains in test mode during this release.</p></header><p className="store-status">{paidProducts.length} paid digital Kits · 1 free starter pack · AI membership sold separately</p><section className="store-product-grid" aria-label="Available digital Kits">{paidProducts.map(product=><ProductCard key={product.id} product={product}/>)}</section><FreeStarterPack/><StoreHelp/></>}

function ProductCard({product}){
 const count=stats(product),sample=productSamples[product.id];
 const visual=sample?.hero||[
  {image:strengthSample.hero.learn,alt:'Strength movement categories from the Core Guide'},
  {image:'/images/shop/beginner-strength-kit/sample/workbook-guided.webp',alt:'Worked strength workbook page'},
  {image:strengthSample.hero.plan,alt:'Completed strength planning example'}
 ];
 return <article className={`store-product-card store-product-${sample?.variant||'strength'}`}>
  <Link href={`/guides/${product.slug}`} className="store-card-visual" aria-label={`Explore ${product.title}`}>
   {visual.map((item,index)=><img key={item.image} src={item.image} width="1489" height="2105" loading="lazy" decoding="async" alt={index===0?item.alt:''}/>)}
   <span aria-hidden="true">Inside the Kit · real pages</span>
  </Link>
  <div className="store-card-content"><span className="eyebrow">{product.bestFor}</span><h2><Link href={`/guides/${product.slug}`}>{product.title}</Link></h2><p>{outcomes[product.id][0][1]}</p><div className="store-card-footer"><span>{count.pdfs} PDFs{count.sheets?` + ${count.sheets} editable tracker`:''}</span><strong>{money(product)}</strong></div><Link className="button" href={`/guides/${product.slug}`}>Explore this Kit →</Link></div>
 </article>;
}

function ProductDetail({product}){
 const count=stats(product),isStrength=product.id==='beginner-strength-kit',sample=productSamples[product.id];
 const items=previewsForProduct(product.id,isStrength?strengthSample.previews:sample?.previews||[]);
 return <><header className="store-heading"><span className="eyebrow">DIGITAL KIT · ONE-TIME PURCHASE</span><h1>{product.title}</h1><p>{product.summary}</p></header>
  <div className="store-detail strength-detail"><ProductHero product={product} count={count}/><PdfCommerce product={product}/></div>
  <ProductFilePreviewGallery items={items} files={product.files} featuredFileIds={featuredPreviewFileIds[product.id]} productTitle={product.title}/>
  <section className="store-included"><h2>What this Kit helps you do</h2><div className="store-columns">{outcomes[product.id].map(([title,text])=><div key={title}><h3>{title}</h3><p>{text}</p></div>)}</div></section>
  {product.sections.length>0&&<MemberAdvantage sections={product.sections.length}/>}
  {product.id==='24-solar-terms-kit'?<section className="store-free-pack"><div><span className="eyebrow">FREE · EXPLORE BEFORE CHOOSING</span><h2>Browse the 24 Solar Terms online</h2><p>Read the free term guides and related recipes to see how FitRooted separates seasonal traditions from modern cooking.</p></div><Link className="button secondary" href="/knowledge/chinese-wellness/seasons">Explore the seasons →</Link></section>:<FreeStarterPack/>}
  <StoreHelp/>
 </>;
}

function ProductHero({product,count}){
 const visual=detailHeroSamples[product.id];
 return <div className={`store-unified-hero store-unified-hero-${visual.tone}`} role="group" aria-label={`${product.title} previewed with one real PDF page`}>
  <div className="store-unified-hero-art"><img src={visual.image} width="1489" height="2105" loading="eager" fetchPriority="high" decoding="async" alt={visual.alt}/><div className="store-unified-hero-context"><span className="eyebrow">REAL PAGE · INSIDE THE KIT</span><strong>{visual.heading}</strong><small>{visual.source}</small><a href="#preview-heading">Explore more samples ↓</a></div></div>
  <div className="store-unified-hero-facts"><strong>{count.pdfs} PDFs{count.sheets>0&&<> <span aria-hidden="true">·</span> {count.sheets} editable tracker</>}</strong><span>Digital files · private delivery after test payment</span></div>
 </div>;
}


function MemberAdvantage({sections}){return <section className="store-member-advantage"><div><span className="eyebrow">OPTIONAL MEMBER ADVANTAGE</span><h2>Keep the Kit. Add ongoing help when you want it.</h2><p>Every file works without Membership and remains in My Library after purchase. Membership is a separate service for applying what you own over time.</p></div><div className="store-member-steps" role="list"><article role="listitem"><b aria-hidden="true">1</b><strong>Ask by section</strong><span>Choose one of the {sections} Kit sections so the assistant uses only linked checked Knowledge.</span></article><article role="listitem"><b aria-hidden="true">2</b><strong>Keep the useful answer</strong><span>Save a completed answer in My Library, then create a separate plan step only when it is useful.</span></article><article role="listitem"><b aria-hidden="true">3</b><strong>Record what happened</strong><span>Use Activity Log and Weekly Review to decide what to keep or adjust.</span></article></div><Link className="button secondary" href="/pricing">Compare Membership →</Link></section>}

function FreeStarterPack(){return <section className="store-free-pack"><div><span className="eyebrow">FREE · NO ACCOUNT REQUIRED</span><h2>{freeStarterPack.title}</h2><p>{freeStarterPack.summary}</p><p>{freeStarterPack.files[0].pages} pages · English PDF · Version {freeStarterPack.version}</p></div><a className="button secondary" href={freeStarterPack.sampleUrl}>Download the free pack →</a></section>}
function UnavailableProduct(){return <div className="library-empty"><h1>This product is not available</h1><p>Return to the Digital Shop to inspect the currently available Kits.</p><Link className="button" href="/guides">Browse Digital Shop →</Link></div>}
function StoreHelp(){return <section className="store-help"><h2>From preview to private delivery</h2><ol className="store-columns"><li><h3>Inspect real pages</h3><p>Review the exact file list and real previews before choosing.</p></li><li><h3>Use Stripe Test</h3><p>Sign in, choose one Kit and complete its fixed test price. No real payment is taken.</p></li><li><h3>Start in My Library</h3><p>After server confirmation, download any private file. Expired links can be renewed.</p></li></ol><details><summary>Does a Kit include AI Membership?</summary><p>No. Each purchase includes only its listed files. Membership is billed and managed separately.</p></details><details><summary>Can I download the files again?</summary><p>Yes. Sign in with the purchasing account and create a new five-minute link for each file in My Library.</p></details><details><summary>What happens if payment is pending or cancelled?</summary><p>Files unlock only after server confirmation. A cancelled or expired checkout does not grant access.</p></details><details><summary>How do refunds and digital delivery work?</summary><p>Read the terms before checkout. My Library records refund or withdrawal requests and gives you a support reference.</p><Link href="/refunds">Refund and withdrawal information →</Link></details></section>}
