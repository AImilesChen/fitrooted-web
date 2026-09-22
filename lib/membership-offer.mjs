export const membershipBenefits=[
 {id:'knowledge',label:'Full Knowledge',description:'Read every complete source-backed answer, including member-only deep topics.'},
 {id:'coach',label:'Knowledge Coach',description:'Ask follow-up questions grounded in published FitRooted Knowledge and visible sources.'},
 {id:'remember',label:'Remember',description:'Keep confirmed practical preferences, recent conversations and saved Knowledge together.'},
 {id:'plan',label:'Plan & Review',description:'Move a Knowledge next step into My Plan, record what happened and review one adjustment.'}
];

const fullFeatureIds=membershipBenefits.map(item=>item.id);
export const membershipPlans=[
 {id:'free',name:'Free account',price:'$0',period:'',taskLimit:5,taskPeriod:'lifetime',featureIds:['sample-knowledge','coach'],description:'Try the complete loop before deciding.',cta:'Start free',href:'/login?next=%2Fai'},
 {id:'standard',name:'Standard',price:'US$12.99',period:'/ month',taskLimit:150,taskPeriod:'billing month',featureIds:fullFeatureIds,description:'The complete Knowledge and coaching system for regular use.',cta:'Choose Standard in Stripe Test',href:'/account/billing'},
 {id:'plus',name:'Plus',price:'US$24.99',period:'/ month',taskLimit:400,taskPeriod:'billing month',featureIds:fullFeatureIds,description:'The same complete system with more monthly AI use.',cta:'Choose Plus in Stripe Test',href:'/account/billing'}
];
