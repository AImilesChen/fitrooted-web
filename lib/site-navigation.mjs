export const siteNavigation=[
 {id:'knowledge',label:'Knowledge',match:path=>(path.startsWith('/knowledge')&&!path.startsWith('/knowledge/chinese-wellness'))||path.startsWith('/answers')||path==='/search'||path==='/start'||path==='/sources'||path==='/methodology',featured:{href:'/knowledge',label:'Knowledge home',description:'Browse checked fitness answers and practical starting points.'},items:[
  {href:'/start',label:'Find my starting point',description:'Answer three questions and get a useful place to begin.'},
  {href:'/knowledge/fat-loss',label:'Fat loss',description:'Activity, progress and realistic expectations.'},
  {href:'/knowledge/strength-training',label:'Training',description:'Strength and cardio for the time and equipment you have.'},
  {href:'/knowledge/nutrition',label:'Nutrition',description:'Clear everyday food guidance.'},
  {href:'/knowledge/recovery',label:'Habits & recovery',description:'Consistency, rest and adapting to real life.'},
  {href:'/methodology',label:'How we check answers',description:'See the research and review method.'},
  {href:'/sources',label:'Source library',description:'Inspect the named sources behind published answers.'},
 ]},
 {id:'shop',label:'Shop',match:path=>path.startsWith('/guides'),featured:{href:'/guides',label:'Digital Shop',description:'One-time purchase Kits with practical files you can keep.'},items:[
  {href:'/guides/fat-loss-strength-starter',label:'Fat Loss & Strength Starter Kit',description:'A structured beginning for training and everyday habits.'},
  {href:'/app/library?tab=kits',label:'My purchased Kits',description:'Open private downloads and files you already own.'},
 ]},
 {id:'wellness',label:'Wellness',match:path=>path.startsWith('/knowledge/chinese-wellness'),featured:{href:'/knowledge/chinese-wellness',label:'Chinese Wellness home',description:'Explore movement, food, routines and seasonal traditions.'},items:[
  {href:'/knowledge/chinese-wellness/movement',label:'Movement & Qigong',description:'Short learning paths, Baduanjin and guided practice.'},
  {href:'/knowledge/chinese-wellness/routines',label:'Daily Routines',description:'Build a practical morning or evening routine.'},
  {href:'/knowledge/chinese-wellness/recipes',label:'Recipes',description:'Find Chinese home-cooking recipes by dish or ingredient.'},
  {href:'/knowledge/chinese-wellness/meals',label:'Meal Planner',description:'Create menus and keep a checked shopping list.'},
  {href:'/knowledge/chinese-wellness/seasons',label:'Seasons & 24 Solar Terms',description:'Culture, observations and seasonal experiences.'},
 ]},
 {id:'coach',label:'AI Coach',match:path=>path==='/ai'||path.startsWith('/app/chat'),featured:{href:'/ai',label:'Open Knowledge Coach',description:'Ask follow-up questions from checked FitRooted Knowledge.'},items:[
  {href:'/knowledge',label:'Choose an answer first',description:'Read a published answer, then ask about its context.'},
  {href:'/app/library?tab=saved',label:'Saved answers',description:'Return to Knowledge and AI answers saved to your account.'},
 ]},
 {id:'membership',label:'Membership',match:path=>path==='/pricing',featured:{href:'/pricing',label:'Plans & benefits',description:'Compare AI allowances and the member workflow.'},items:[
  {href:'/app/account?tab=membership',label:'My membership',description:'Check your current plan, allowance and billing access.'},
  {href:'/guides',label:'Kits are separate',description:'Browse one-time purchases that remain yours.'},
 ]},
];

export const requiredNavigationRoutes=[
 '/knowledge','/start','/guides','/knowledge/chinese-wellness','/knowledge/chinese-wellness/movement','/knowledge/chinese-wellness/routines','/knowledge/chinese-wellness/recipes','/knowledge/chinese-wellness/meals','/knowledge/chinese-wellness/seasons','/ai','/pricing','/app/library?tab=kits','/app/account?tab=membership',
];
