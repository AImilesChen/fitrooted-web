// Checked against the author's public explanations, not a full copy of Tiny Habits.
const checked='2026-09-07';
const source=(id,title,url)=>({id,type:'author_guidance',displayType:'Author’s public method explanation',title,author:'BJ Fogg',edition:'Public web explanation; no publication date shown',publisher:'BJ Fogg / Tiny Habits',url,rights_status:'approved',usage_scope:['public_explanation'],access_basis:'Original short explanation of publicly described methods with direct links. No book pages, illustrations, worksheets or substantial quotations reproduced.',checked_at:checked});
export const habitSources=[
 source('fogg-model','Fogg Behavior Model','https://www.behaviormodel.org/home'),
 source('fogg-design','Design Your Habits','https://tinyhabits.com/design/'),
 source('fogg-anchor','Find a Good Spot','https://tinyhabits.com/good-spot/'),
 source('fogg-celebration','Rewire Your Brain','https://tinyhabits.com/rewire/'),
];
const claim=(id,source_id,location,support_note)=>({id,source_id,location,support_note,url:habitSources.find(item=>item.id===source_id).url,claim_type:'inference',evidence_status:'verified'});
export const habitAnswer={
 id:'habit-first',slug:'staying-consistent',title:'How can I make exercise easier to keep doing?',topic:'recovery',
 description:'Try a smaller starting action, a reliable daily cue and an immediate moment of encouragement. Adjust the design when it does not fit.',
 keywords:['consistency','consistent','habit','habits','motivation','reward','rewards','keep going','stick with','give up','fogg'],
 quick:'Try making the beginning easier and linking it to something already in your day. BJ Fogg’s Tiny Habits method combines a small action, an existing routine as a cue, and immediate celebration. Treat this as a method to experiment with, not a guarantee that exercise will become automatic.',
 applies:'Adults aged 18–64 building ordinary activity routines. This page addresses getting started consistently; it does not set an individual exercise programme.',
 sections:[
  {id:'make-start-easier',title:'Look beyond willpower',text:'Fogg’s model considers motivation, ability and a prompt together. If an action does not happen, examine its difficulty and cue as well as your desire to do it. This is the author’s behaviour-design framework, not a test of your character.',claims:['habit-model']},
  {id:'attach-small-action',title:'Choose a small action and a natural cue',text:'Pick an existing routine that happens in the right place and at a useful frequency. Attach a very small action to it. Fogg encourages revising the pairing when it fails to fit everyday life.',claims:['habit-anchor','habit-design']},
  {id:'notice-success',title:'Celebrate immediately',text:'In Fogg’s method, celebration means creating a positive feeling during or straight after the action. A natural smile or brief self-encouragement may suit you. A purchase a week later is different from this immediate technique. No spending is required.',claims:['habit-celebration']},
  {id:'grow-gradually',title:'Separate starting from sufficient exercise',text:'Getting ready is a useful beginning, but it is not the same as completing a workout. For actual activity, HHS advises inactive adults to start with short periods and increase gradually. Building a cue does not replace learning movements or planning a balanced routine.',claims:['habit-gradual']},
 ],
 steps:['Choose one small starting action you want to try.','Connect it to an existing daily event in the same place.','Acknowledge completing it immediately in a way that feels natural.','If it does not happen, adjust the cue or simplify the action and try again.'],
 example:'FitRooted example: when you finish putting away lunch, open the walking route you chose. Briefly acknowledge that you started. If lunch happens somewhere unsuitable, choose another cue. Opening a route is preparation, not recorded exercise.',
 pitfall:'Do not turn a missed attempt into a punishment or make your minimum action harder each day. First check whether the cue and action fit.',
 next:'Write down one cue and one small action. Try the pairing, then note what made it easy or awkward.',
 related:['getting-started','restart-after-break','two-days-a-week'],
 claims:[
  claim('habit-model','fogg-model','How Behavior Works; B=MAP','Fogg describes motivation, ability and a prompt occurring together. This is attribution to his model, not independent proof of every application.'),
  claim('habit-anchor','fogg-anchor','Where is a good spot?; anchor criteria and final revision paragraph','An existing routine is the cue; frequency, location and theme matter; unsuccessful anchors can be revised.'),
  claim('habit-design','fogg-design','Design new habits in your life; My advice','Small behaviours are paired with existing routines, and pairings can be redesigned.'),
  claim('habit-celebration','fogg-celebration','My breakthrough technique; Celebration is a skill','Fogg describes an individually meaningful positive feeling during or immediately after an action. FitRooted does not promise rapid or universal habit formation.'),
  {id:'habit-gradual',source_id:'hhs-2018',location:'Chapter 4: Active Adults, p. 62',url:'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf#page=62',support_note:'Inactive adults are advised to begin with short periods of activity and increase gradually. This source does not validate the Tiny Habits framework.',claim_type:'modern_evidence',evidence_status:'verified'},
 ],
 status:'published',author:'FitRooted',reviewer:'AI-assisted source comparison; no independent professional review',reviewed_at:checked,published_at:checked,content_rights_status:'approved',reading_minutes:3,
 review_method:'Original explanations checked against BJ Fogg’s public web pages and the named HHS passage. We have not checked an entire edition of Tiny Habits or supplied book page numbers. Application examples are ours; no author endorsement or independent professional review is claimed.',
};
