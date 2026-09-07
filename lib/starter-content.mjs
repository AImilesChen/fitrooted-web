// Original educational drafts. Source access is not independent professional review.
export const references = [
  { id: 'cdc-activity', title: 'What Counts as Physical Activity for Adults', author: 'Centers for Disease Control and Prevention', url: 'https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html', location: 'Aerobic activity - what counts?; Muscle strengthening - what counts?' },
  { id: 'hhs-questions', title: 'Physical Activity Guidelines Questions & Answers', author: 'U.S. Department of Health and Human Services, ODPHP', url: 'https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/about-physical-activity-guidelines/questions-answers', location: 'Questions and answers on the second edition; starting small and building activity' },
  { id: 'niddk-start', title: 'Tips for Starting Physical Activity', author: 'National Institute of Diabetes and Digestive and Kidney Diseases', url: 'https://www.niddk.nih.gov/health-information/weight-management/tips-get-active/tips-starting-physical-activity', location: 'How much and what kinds of physical activity do I need? (opening paragraphs only)' },
  { id: 'nhs-eatwell', title: 'The Eatwell Guide', author: 'NHS', url: 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/', location: 'Introduction; Starchy foods; Protein foods; Combination foods' },
  { id: 'nccih-tai-chi', title: 'Tai Chi: What You Need To Know', author: 'National Center for Complementary and Integrative Health', url: 'https://www.nccih.nih.gov/health/tai-chi-what-you-need-to-know', location: 'What is tai chi? (cultural description only)' },
].map((reference) => ({ ...reference, type: 'official-web-guidance', sourceChecked: { date: '2026-09-07', method: 'Automated access and comparison with the named section', independentlyReviewed: false } }));

export const articles = [
  {
    slug: 'getting-started', title: 'Build a first week you can actually repeat', topic: 'strength-training',
    description: 'Choose an activity, give it a place in your week, and keep a smaller backup option.',
    sections: [
      { heading: 'Start with a repeatable appointment', text: 'Choose a familiar activity you enjoy and a realistic time to do it. Write down the place, the day and what you need before starting. For example: after work on Tuesday, put on walking shoes and take a familiar route. This is a planning example, not a prescribed workout.' },
      { heading: 'Understand the bigger picture', text: 'CDC guidance for adults includes both aerobic activity and muscle-strengthening activity. Walking, cycling and resistance exercises are different ways to be active. You do not need to buy a gym membership before you can begin building a routine.', sourceIds: ['cdc-activity'] },
      { heading: 'Make room for a smaller version', text: 'Write a second option for a busy day: a shorter familiar route, or moving the appointment to another available slot. Choose the backup in advance so a change of plans does not require a whole new decision. The worksheet is a place to organize your choices; it does not judge whether you worked hard enough.' },
      { heading: 'Your next step', text: 'Open the free starter workbook. Fill in one activity appointment and one backup option. Afterward, record what you did and whether the timing worked. If you want to learn unfamiliar exercise technique, seek instruction from a qualified fitness professional instead of guessing from a short description.' },
    ], sourceIds: ['cdc-activity'],
  },
  {
    slug: 'restart-after-break', title: 'Restart after a busy period without playing catch-up', topic: 'recovery',
    description: 'An ordinary schedule break calls for a fresh starting point, not a punishment session.',
    sections: [
      { heading: 'Look at the week you have now', text: 'Use this page for a break caused by travel, work or lost routine. Set aside what your old calendar looked like. List the time, space and equipment you have this week. A plan written for a different schedule is not a useful test of your motivation.' },
      { heading: 'Build gradually', text: 'NIDDK introduces getting active with a simple principle: begin slowly and build from there. HHS also explains that starting with a smaller amount may be more achievable for an inactive person than immediately attempting the full weekly guideline. Neither source promises a single restart schedule that fits everyone.', sourceIds: ['niddk-start', 'hhs-questions'] },
      { heading: 'Use a scheduling reset', text: 'Pick a familiar activity and book one realistic opportunity to do it. Keep the rest of your plan flexible while you find out whether that appointment works. At the end of the week, decide whether to repeat the arrangement, move it, or make it simpler. These are organizational choices, not a calculated training progression.' },
      { heading: 'Keep the boundary clear', text: 'This article does not cover returning after illness, injury, surgery or pregnancy. Do not use the workbook as a recovery plan. Get appropriate professional guidance for those situations. There is no need to share those details with FitRooted.' },
    ], sourceIds: ['niddk-start', 'hhs-questions'],
  },
  {
    slug: 'understanding-progress', title: 'Track your routine without turning it into a body score', topic: 'fat-loss',
    description: 'Use a short activity log to answer one useful question: is this routine workable?',
    sections: [
      { heading: 'Choose a question your log can answer', text: 'A record of your appointments can tell you which days fit your life. It cannot diagnose your health or prove how much body fat you have lost. For this workbook, the question is deliberately narrow: what did I plan, what did I do, and what got in the way?' },
      { heading: 'Keep the record small', text: 'Record the activity name, an optional duration and whether you completed your intended appointment. Leave out weight, body measurements, symptoms and food totals. For example: Wednesday - familiar walk - 15 minutes - moved to lunchtime. That entry helps you improve the schedule without rating your body.' },
      { heading: 'Read the pattern before changing the plan', text: 'If evening appointments keep being missed, try another time or a simpler preparation step. If the week worked, repeating it is a valid choice. HHS supports building activity gradually; it does not require a personal record every session.', sourceIds: ['hhs-questions'] },
      { heading: 'Define a useful four-week result', text: 'At the end of four weeks, write down one appointment you want to keep and one practical obstacle you have solved. This is a habit review, not a fat-loss prediction. You can use the printed pages without an account or uploading your notes.' },
    ], sourceIds: ['hhs-questions'],
  },
  {
    slug: 'everyday-meals', title: 'Make everyday meals easier to organize', topic: 'nutrition',
    description: 'Use familiar foods and a short shopping list instead of searching for a perfect fitness menu.',
    sections: [
      { heading: 'Think across the day or week', text: 'The NHS Eatwell Guide describes a balance across food groups over a day or week, rather than requiring every meal to look identical. It includes starchy foods, fruit and vegetables, protein foods, dairy or alternatives, and oils. This is general food education, not an individual meal prescription.', sourceIds: ['nhs-eatwell'] },
      { heading: 'Start from a meal you already make', text: 'Write down the ingredients in one familiar meal. A rice bowl, sandwich or pasta dish can contain several food groups; the NHS explicitly discusses this for combination foods. For a planning example, list rice, vegetables and beans for a bowl, then check which ingredients are already in the kitchen.', sourceIds: ['nhs-eatwell'] },
      { heading: 'Give the shopping list a job', text: 'Choose two meals you would like to prepare. Put only the missing ingredients on your list and choose a convenient shopping time. Add one low-effort option for a busy evening. These are practical organization prompts, not claims that particular foods burn fat or that a certain menu will change your weight.' },
      { heading: 'Keep this general', text: 'This guide does not set calories, macros, portions for your body, or restrictive rules. It is not intended to manage a condition, allergy or eating disorder. Individual dietary requirements need appropriate professional advice. You do not need to send FitRooted food diaries or personal health information.' },
    ], sourceIds: ['nhs-eatwell'],
  },
  {
    slug: 'wellness-context', title: 'Explore Chinese movement traditions without treatment claims', topic: 'chinese-wellness',
    description: 'A cultural introduction to tai chi, with a clear distinction between learning and healthcare.',
    sections: [
      { heading: 'What the term refers to', text: 'NCCIH describes tai chi as a practice combining gentle, slow movements, postures, controlled breathing and a meditative focus. Its origins are in Chinese martial arts. That description is useful cultural context; it is not a promise of a particular result for you.', sourceIds: ['nccih-tai-chi'] },
      { heading: 'Choose an introduction you can assess', text: 'If you are curious, look for a clearly described beginner class. Before booking, check who teaches it, what the session involves, whether beginners are welcome and how participants can ask questions. Watching an introduction can help you decide whether the style interests you. A short article cannot teach the movement sequence.' },
      { heading: 'Separate tradition from a sales promise', text: 'FitRooted uses this section for cultural learning and everyday movement interests. We do not translate traditional explanations into claims about detoxing, changing hormones, treating symptoms or replacing care. An old practice is not automatically evidence for a modern commercial promise.' },
      { heading: 'Keep your main plan simple', text: 'You can write a class you want to explore in the workbook as an interest, without making it a requirement or calling it a treatment. There are no herbal products, supplements, diagnoses or condition-specific exercises in this sample. Participation and instruction should be appropriate to your circumstances.' },
    ], sourceIds: ['nccih-tai-chi'],
  },
].map((article) => ({
  ...article,
  status: 'draft',
  contentType: 'general-education',
  sourceChecked: { date: '2026-09-07', method: 'Automated source comparison; original planning examples identified in text', independentlyReviewed: false },
  reviewStatus: 'Independent editorial review pending',
  notice: 'Free educational draft for adults. Not medical advice or a personalized exercise or nutrition plan.',
}));

export const starterWorkbook = {
  title: 'Start Strong: Four-Week Habit Workbook',
  href: '/downloads/fitrooted-starter-sample.pdf',
  status: 'draft',
  access: 'free',
  pages: 8,
  description: 'A free editorial sample with four weekly planning and recording sheets. Not the paid guide.',
};
