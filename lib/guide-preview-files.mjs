// Every public sample is tied to one deliverable file, rather than a product-wide carousel.
export const previewFileIds = {
  'fat-loss-starter-kit': {
    'Core Guide': 'fat-loss-core-guide',
    'Start Here': 'fat-loss-start-here',
    'Weekly Planner': 'fat-loss-weekly-planner',
    'Knowledge Map': 'fat-loss-knowledge-map',
    '12-Week Tracker': 'fat-loss-progress-tracker',
  },
  'beginner-strength-kit': {
    'Start Here': 'strength-start-here',
    'Core Guide': 'strength-core-guide',
    'Starter Workbook': 'strength-workbook',
    'Equipment Starter Sheets': 'strength-starter-sheets',
    'Weekly Planner': 'strength-planner',
    'Progress Review': 'strength-progress-review',
  },
  'consistency-restart-kit': {
    'Core Guide': 'consistency-core-guide',
    'Restart Scenario Playbook': 'consistency-scenario-playbook',
    'Main Plan, Backup and Busy Week Pack': 'consistency-plan-pack',
    'Restart Workbook': 'consistency-restart-workbook',
    'Weekly Reflection and Consistency Tracker': 'consistency-reflection-tracker',
    'Four-Week Decision Log': 'consistency-decision-log',
  },
  'planning-progress-kit': {
    '12-Week Overview': 'planning-overview',
    'Planning and Review Guide': 'planning-review-guide',
    'Weekly Planner': 'planning-weekly-planner',
    'Activity and Strength Log': 'planning-activity-log',
    'Weekly and Monthly Review Book': 'planning-review-book',
  },
};

export const extraPreviewItems = {
  'fat-loss-starter-kit': [
    {fileId:'fat-loss-workbook',label:'WORKED EXAMPLE',image:'/images/shop/fat-loss-starter-kit/sample/workbook-example.webp',alt:'Worked example for two available days in the Starter Workbook',title:'Turn available time into a first structure',caption:'A completed example shows what to write before filling your own workbook.',pages:'Page 2 of 13'},
    {fileId:'fat-loss-quick-cards',label:'REFERENCE CARDS',image:'/images/shop/fat-loss-starter-kit/sample/quick-cards-inside.webp',alt:'Two printable quick reference cards from the Fat Loss Starter Kit',title:'Keep two decisions close at hand',caption:'Printable cards summarise common starting decisions.',pages:'Page 1 of 3'},
  ],
  'beginner-strength-kit': [
    {fileId:'strength-learning-log',label:'RECORD',image:'/images/shop/beginner-strength-kit/sample/learning-log-inside.webp',alt:'Movement Learning Log working page with spaces for instruction and open questions',title:'Record a learning session',caption:'A working page keeps completed practice and unanswered technique questions separate.',pages:'Page 2 of 8'},
    {fileId:'strength-knowledge-map',label:'FIND AN ANSWER',image:'/images/shop/beginner-strength-kit/sample/knowledge-map-inside.webp',alt:'Strength Knowledge Map page with technique and equipment questions',title:'Find the right checked answer',caption:'Questions about technique and equipment lead back to FitRooted Knowledge.',pages:'Page 3 of 5'},
    {fileId:'strength-applied-guide',label:'APPLIED GUIDE',image:'/images/shop/beginner-strength-kit/sample/applied-guide-inside.webp',alt:'Applied Guide movement family field guide page',title:'Use the movement field guide',caption:'A practical page connects movement categories to questions to take into practice.',pages:'Page 3 of 13'},
  ],
  'consistency-restart-kit': [
    {fileId:'consistency-start-here',label:'START',image:'/images/shop/consistency-restart-kit/sample/start-route-inside.webp',alt:'Start Here page showing which restart tool to open for each problem',title:'Choose the page you need',caption:'A route through the Kit based on the interruption you are facing.',pages:'Page 2 of 4'},
    {fileId:'consistency-barrier-workbook',label:'WORKED EXAMPLE',image:'/images/shop/consistency-restart-kit/sample/barrier-workbook-inside.webp',alt:'Barrier and Cue Workbook page with a worked late-meeting example and writing fields',title:'Name the event and its cue',caption:'A worked example sits above space to write your own plan, barrier and next action.',pages:'Page 2 of 6'},
    {fileId:'consistency-knowledge-map',label:'FIND AN ANSWER',image:'/images/shop/consistency-restart-kit/sample/knowledge-map-inside.webp',alt:'Consistency Knowledge Map page with questions about barriers',title:'Ask about the barrier',caption:'Specific questions link the record to checked Knowledge.',pages:'Page 2 of 5'},
    {fileId:'consistency-review-cards',label:'REFERENCE CARDS',image:'/images/shop/consistency-restart-kit/sample/review-cards-inside.webp',alt:'Restart and Review Cards page for missed actions and busy weeks',title:'Use a card in a busy week',caption:'Compact prompts for a missed action and a busy week.',pages:'Page 1 of 3'},
  ],
  'planning-progress-kit': [
    {fileId:'planning-start-here',label:'START',image:'/images/shop/planning-progress-kit/sample/start-format-inside.webp',alt:'Start Here page comparing printable and digital planning formats',title:'Choose your recording format',caption:'Decide where final records will live before filling the planner.',pages:'Page 2 of 4'},
    {fileId:'planning-cardio-log',label:'RECORD',image:'/images/shop/planning-progress-kit/sample/cardio-log-inside.webp',alt:'Walking and Cardio Log printable working page',title:'Record walking and cardio',caption:'A printable form for explicit activity records, with space left to write.',pages:'Page 2 of 7'},
  ],
};

export const featuredPreviewFileIds = {
  'fat-loss-starter-kit': ['fat-loss-start-here','fat-loss-quick-cards','fat-loss-progress-tracker'],
  'beginner-strength-kit': ['strength-start-here','strength-workbook','strength-applied-guide'],
  'consistency-restart-kit': ['consistency-start-here','consistency-knowledge-map','consistency-reflection-tracker'],
  'planning-progress-kit': ['planning-start-here','planning-review-guide','planning-weekly-planner'],
};

export function previewsForProduct(productId, existingItems){
  const ids=previewFileIds[productId]||{};
  return [
    ...existingItems.map(item=>({...item,fileId:ids[item.file]})),
    ...(extraPreviewItems[productId]||[]).map(item=>({...item,format:'PDF',file:item.fileId})),
  ];
}
