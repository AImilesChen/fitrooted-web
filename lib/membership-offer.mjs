export const membershipBenefits=[
 {id:'knowledge',label:'Complete Knowledge Library',description:'Read every published answer in full, with practical steps and the checked sources behind it.',planCopy:'Every published answer, practical step and source'},
 {id:'coach',label:'Monthly Knowledge Coach',description:'Ask source-linked follow-up questions and preview records with a monthly AI allowance.',planCopy:'Source-linked questions and record previews'},
 {id:'plan',label:'Knowledge to My Plan',description:'Turn a checked Knowledge next step into an editable draft and confirm it only when it fits.',planCopy:'Move checked next steps into an editable plan'},
 {id:'review',label:'Ongoing Weekly AI Review',description:'Review selected confirmed records and inspect a suggested adjustment before accepting it.',planCopy:'Review records and inspect an adjustment'},
 {id:'kits',label:'AI Support for Kits You Own',description:'Ask about a section of a Digital Kit you purchased. Membership does not include the Kit files.',planCopy:'Ask about sections in Kits you have purchased'}
];

export const accountFeatures=[
 'Save Knowledge and organise reading',
 'Create manual plans and activity records',
 'Keep reading history and confirmed context',
 'Export data and manage privacy choices'
];

const fullFeatureIds=membershipBenefits.map(item=>item.id);
export const membershipPlans=[
 {id:'free',name:'Free account',price:'$0',period:'',taskLimit:5,taskPeriod:'lifetime',featureIds:['sample-knowledge','coach'],description:'Explore the system before subscribing.',audience:'For trying Knowledge, one review and a few AI questions.',cta:'Start free',href:'/login?next=%2Fai'},
 {id:'standard',name:'Standard',price:'US$12.99',period:'/ month',taskLimit:150,taskPeriod:'billing month',featureIds:fullFeatureIds,description:'The complete member system for regular use.',audience:'For weekly learning, questions, planning and review.',usageHint:'About 5 tasks a day across a 30-day billing month.',cta:'Choose Standard in Stripe Test',href:'/account/billing'},
 {id:'plus',name:'Plus',price:'US$24.99',period:'/ month',taskLimit:400,taskPeriod:'billing month',featureIds:fullFeatureIds,description:'The complete member system for frequent AI use.',audience:'For frequent follow-ups, record previews and reviews.',usageHint:'About 13 tasks a day across a 30-day billing month.',cta:'Choose Plus in Stripe Test',href:'/account/billing'}
];
