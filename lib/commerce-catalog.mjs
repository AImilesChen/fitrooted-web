const sources={
 cdcActivity:{id:'cdc-activity',title:'What Counts as Physical Activity for Adults',publisher:'Centers for Disease Control and Prevention',url:'https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html'},
 hhsGuidelines:{id:'hhs-guidelines',title:'Physical Activity Guidelines for Americans, 2nd edition',publisher:'U.S. Department of Health and Human Services',url:'https://health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf'},
 hhsQuestions:{id:'hhs-questions',title:'Physical Activity Guidelines Questions & Answers',publisher:'U.S. Department of Health and Human Services',url:'https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/about-physical-activity-guidelines/questions-answers'},
 niddkStart:{id:'niddk-start',title:'Staying Active at Any Size',publisher:'National Institute of Diabetes and Digestive and Kidney Diseases',url:'https://www.niddk.nih.gov/health-information/weight-management/staying-active-at-any-size'},
 nhsEatwell:{id:'nhs-eatwell',title:'The Eatwell Guide',publisher:'National Health Service',url:'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/'}
};

const flagshipSections=[
 {id:'understand-fat-loss',title:'Understand fat loss',purpose:'Separate changes in body weight from claims about body fat, and organise realistic questions before choosing an action.',knowledge:['fat-loss-expectations','strength-and-cardio'],sourceIds:['hhs-guidelines']},
 {id:'strength-foundations',title:'Strength foundations',purpose:'Understand major muscle groups, beginner learning routes, equipment choices and gradual progression without prescribing an individual programme.',knowledge:['strength-and-cardio','home-equipment','two-days-a-week'],sourceIds:['cdc-activity','hhs-guidelines']},
 {id:'cardio-and-activity',title:'Cardio and everyday activity',purpose:'Compare aerobic activity, walking and strength work, then identify realistic opportunities in the week.',knowledge:['strength-and-cardio','two-days-a-week'],sourceIds:['cdc-activity','hhs-questions']},
 {id:'everyday-food',title:'Everyday food structure',purpose:'Use familiar meals, food groups and labels to organise shopping without calorie prescriptions or guaranteed outcomes.',knowledge:['balanced-meals'],sourceIds:['nhs-eatwell']},
 {id:'common-questions',title:'Common questions',purpose:'Answer six frequent starting questions and link every explanation back to the free FitRooted knowledge library.',knowledge:['fat-loss-expectations','strength-and-cardio','two-days-a-week','home-equipment','staying-consistent'],sourceIds:['cdc-activity','hhs-questions','niddk-start']},
 {id:'build-your-structure',title:'Build your starting structure',purpose:'Turn what the reader has learned into a main option, a lower-effort backup and one review question.',knowledge:['staying-consistent','two-days-a-week'],sourceIds:['hhs-questions','niddk-start']}
];

const flagshipFiles=[
 {id:'fat-loss-core-guide',role:'guide',title:'Core Guide',format:'PDF',pages:31,filename:'fat-loss-starter-kit-core-guide-v1.pdf',deliveryStatus:'ready',public:false,sha256:'273fb007627dd53f978ab0acb59ccddb2ca837038a9e4748cd766245af224a5e',bytes:41249},
 {id:'fat-loss-workbook',role:'workbook',title:'Starter Workbook',format:'PDF',pages:12,filename:'fat-loss-starter-kit-workbook-v1.pdf',deliveryStatus:'ready',public:false,sha256:'7c6d207429f6f37a556317a98fd6e75b099f12a268ba7f10d0dcef3823cc7621',bytes:14408},
 {id:'fat-loss-weekly-planner',role:'planner',title:'Weekly Planner',format:'PDF',pages:4,filename:'fat-loss-starter-kit-weekly-planner-v1.pdf',deliveryStatus:'ready',public:false,sha256:'c3ef5ebd672d36fc737a71390302e931891c9799bf7328c3157f2d7fe30d8582',bytes:5407},
 {id:'fat-loss-progress-tracker',role:'tracker',title:'12-Week Progress Tracker',format:'PDF',pages:14,filename:'fat-loss-starter-kit-12-week-tracker-v1.pdf',deliveryStatus:'ready',public:false,sha256:'6fb1e7d641dccc2c2000876d60da713b809be48ef900e6b1407cf2bba028a07c',bytes:15109},
 {id:'fat-loss-quick-cards',role:'reference_cards',title:'Six Quick Reference Cards',format:'PDF',pages:6,filename:'fat-loss-starter-kit-quick-cards-v1.pdf',deliveryStatus:'ready',public:false,sha256:'8b037f0bf079f9672a8904531eccca48cbee13dab9ae347e0b775231175afc6f',bytes:9587},
 {id:'fat-loss-digital-tracker',role:'spreadsheet',title:'Digital Tracker',format:'XLSX',pages:null,filename:'fat-loss-starter-kit-12-week-tracker-v1.xlsx',deliveryStatus:'ready',public:false,sha256:'7c3d2bb23c57f5fba6a8d29ea15752d4277a0e3759f9ba2b75a2832f231369b0',bytes:18381},
 {id:'fat-loss-knowledge-map',role:'knowledge_map',title:'30 Questions to Understand Fat Loss',format:'PDF',pages:8,filename:'fat-loss-starter-kit-knowledge-map-v1.pdf',deliveryStatus:'ready',public:false,sha256:'5fadc12d281967e7742a9c3862ffdd75b29e8588938c286aca394cdc56900d17',bytes:12453}
];

const flagshipTools={
 workbookPrompts:['My goal in my own words','What I already do','What gets in the way','Time actually available','Home, gym or walking setting','What I want to understand first','My main option','My smaller backup option','One thing I will review'],
 weeklyPlannerFields:['Available time','Strength learning opportunity','Walking or cardio opportunity','Everyday food decision','Backup option','Question to explore','End-of-week review'],
 progressReviewFields:['What I planned','What I actually did','What became easier','What got in the way','What I learned','One change for next week'],
 quickCards:['Strength vs Cardio','Moderate vs Vigorous','Home vs Gym','Busy Week Backup','Restart After a Break','Food Label Basics'],
 spreadsheetTabs:['Dashboard','Weekly Plan','Activity Log','Strength Log','Weekly Review','Questions'],
 knowledgeMap:[
  {category:'Fat Loss',questions:['What is the difference between weight change and fat loss?','What can exercise realistically contribute?','Why can scale weight vary from day to day?','What expectations should I avoid?','How should I review progress without relying on one number?','Why is there no guaranteed rate that fits everyone?','What information should I record before changing my plan?','When should a general guide give way to individual professional help?']},
  {category:'Training',questions:['How should I combine strength and cardio?','What counts as aerobic activity?','What counts as muscle-strengthening activity?','Can two available days still be useful?','Do I need a gym to begin?','What equipment do I need at home?','How do I learn unfamiliar equipment safely?','What does gradual progression mean for a beginner?']},
  {category:'Nutrition',questions:['What does a balanced meal mean in general guidance?','Do all meals need to look the same?','How can I organise two familiar meals?','What can a food label help me compare?','Why does this Kit avoid a calorie prescription?','How can a shopping list support a realistic week?','What is a lower-effort meal backup?']},
  {category:'Habits',questions:['How can I make a starting action smaller?','What is a useful main plan and backup plan?','How do I restart after a missed week?','How can I identify a practical barrier?','What should I keep when a routine partly works?','How should I review a busy week?','What question should I explore next?']}
 ]
};

export const commerceCatalog=[
 {id:'fat-loss-strength-starter-guide',slug:'fat-loss-strength-starter',sku:'starter-v1',title:'Fat Loss & Strength Starter Guide',kind:'legacy_guide',status:'legacy',visibility:'hidden',bestFor:'Existing owners of the original 16-page guide.',summary:'The original one-file guide retained for version-safe access by its purchasers.',version:'1.0',amountCents:900,currency:'usd',files:[{id:'legacy-starter-pdf',role:'guide',title:'Original Starter Guide',format:'PDF',pages:16,deliveryStatus:'ready'}],sections:[],sourceIds:['cdc-activity','hhs-guidelines','nhs-eatwell']},
 {id:'free-fat-loss-starter-pack',slug:'free-fat-loss-starter-pack',sku:'free-fat-loss-starter-pack-v1',title:'Free Fat Loss Starter Pack',kind:'free_pack',status:'published',visibility:'public',bestFor:'Anyone who wants a careful first overview before choosing a Kit or membership.',summary:'Five common questions, a weekly sheet, a starter checklist and links to checked FitRooted knowledge.',version:'1.0',amountCents:0,currency:'usd',sampleUrl:'/downloads/free-fat-loss-starter-pack-v1.pdf',files:[{id:'free-starter-pack-pdf',role:'starter_pack',title:'Free Fat Loss Starter Pack',format:'PDF',pages:8,filename:'free-fat-loss-starter-pack-v1.pdf',deliveryStatus:'ready',public:true,sha256:'dc971550da68580fbd9edd2e9751c95ad1b0b56f460c8f2bbc787a164bc00803',bytes:17428}],sections:[
  {id:'five-questions',title:'Five common starting questions',purpose:'Short, bounded explanations with links to complete answers.'},
  {id:'weekly-sheet',title:'One-week starting sheet',purpose:'A printable main option, backup option and review prompt.'},
  {id:'starter-checklist',title:'Starter checklist',purpose:'A short check before turning information into an activity plan.'}
 ],sourceIds:['cdc-activity','hhs-questions','niddk-start','nhs-eatwell']},
 {id:'fat-loss-starter-kit',slug:'fat-loss-starter-kit',sku:'fat-loss-starter-kit-v1',title:'Fat Loss Starter Kit',kind:'kit',status:'content_ready',visibility:'preview',bestFor:'Adult beginners and restarters who want to organise activity, everyday food decisions and a reviewable starting routine.',summary:'A source-backed starting system with a guide, workbook, planner, tracker, reference cards and a knowledge map.',version:'1.0',amountCents:1400,currency:'usd',files:flagshipFiles,sections:flagshipSections,tools:flagshipTools,sourceIds:Object.keys(sources).map(key=>sources[key].id)},
 {id:'beginner-strength-kit',slug:'beginner-strength-kit',sku:'beginner-strength-kit-v1',title:'Beginner Strength Kit',kind:'kit',status:'planned',visibility:'hidden',bestFor:'People who want to begin learning strength training at home or in a gym.',summary:'A future strength learning and planning toolkit.',version:'1.0',amountCents:1200,currency:'usd',files:[],sections:[],sourceIds:[]},
 {id:'consistency-restart-kit',slug:'consistency-restart-kit',sku:'consistency-restart-kit-v1',title:'Consistency & Restart Kit',kind:'kit',status:'planned',visibility:'hidden',bestFor:'People organising a restart after a break or a busy period.',summary:'A future barrier, backup-plan and restart toolkit.',version:'1.0',amountCents:900,currency:'usd',files:[],sections:[],sourceIds:[]},
 {id:'planning-progress-kit',slug:'planning-progress-kit',sku:'planning-progress-kit-v1',title:'12-Week Planning & Progress Kit',kind:'toolkit',status:'planned',visibility:'hidden',bestFor:'People who already know what they want to do and need a planning and review system.',summary:'A future planner, log and review toolkit.',version:'1.0',amountCents:700,currency:'usd',files:[],sections:[],sourceIds:[]},
 {id:'complete-starter-bundle',slug:'complete-starter-bundle',sku:'complete-starter-bundle-v1',title:'Complete Starter Bundle',kind:'bundle',status:'planned',visibility:'hidden',bestFor:'People who want the complete starting toolkit after every included Kit is ready.',summary:'A future bundle; it must not be published until every included product is independently deliverable.',version:'1.0',amountCents:2700,currency:'usd',files:[],sections:[],sourceIds:[],includes:['fat-loss-starter-kit','beginner-strength-kit','consistency-restart-kit','planning-progress-kit']}
];

export const commerceSources=Object.values(sources);
export const catalogProduct=idOrSlug=>commerceCatalog.find(product=>product.id===idOrSlug||product.slug===idOrSlug||product.sku===idOrSlug)||null;
export const publicProducts=()=>commerceCatalog.filter(product=>product.visibility==='public'||product.visibility==='preview');
export const flagshipKit=catalogProduct('fat-loss-starter-kit');
export const freeStarterPack=catalogProduct('free-fat-loss-starter-pack');
