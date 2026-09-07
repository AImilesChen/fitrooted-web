"""Original printable learning guide. Full PDF is server-only, never in public."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import simpleSplit
from pypdf import PdfReader, PdfWriter
import base64, hashlib, json

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output/pdf'; OUT.mkdir(parents=True,exist_ok=True)
FULL=OUT/'fitrooted-fat-loss-strength-starter-v1.pdf'
W,H=595.28,841.89
c=canvas.Canvas(str(FULL),pagesize=(W,H),pageCompression=1)
c.setTitle('Fat Loss & Strength Starter Guide | FitRooted | v1.0')
c.setAuthor('FitRooted / mileschen')
GREEN=HexColor('#073e32'); GRAY=HexColor('#53625c'); LIME=HexColor('#d0ed44'); LINE=HexColor('#ccd5cf')
page_no=0
def text(s,x,y,size=11,bold=False,color=GREEN):
 c.setFont('Helvetica-Bold' if bold else 'Helvetica',size);c.setFillColor(color);c.drawString(x,y,s)
def para(s,y,size=11,color=GRAY):
 for line in simpleSplit(s,'Helvetica',size,483):text(line,56,y,size,color=color);y-=size*1.45
 return y-13
def page(title,kicker):
 global page_no
 page_no+=1;text('FitRooted',56,H-48,18,True);text('STARTER GUIDE / v1.0',370,H-45,9,color=GRAY)
 c.setStrokeColor(LINE);c.line(56,H-62,539,H-62)
 text(kicker.upper(),56,H-93,10,True)
 text(title,56,H-132,25,True)
 c.setFillColor(LIME);c.rect(56,H-151,70,5,fill=1,stroke=0)
 c.setStrokeColor(LINE);c.line(56,54,539,54)
 text('General education | English | 7 September 2026 | fitrooted.com',56,35,8,color=GRAY)
 text(str(page_no),523,35,9,color=GRAY)
 return H-184
def block(title,body,y):text(title,56,y,13,True);return para(body,y-24)-7
def blanks(label,y,n=2):
 text(label,56,y,11,True)
 for i in range(n):c.setStrokeColor(LINE);c.line(56,y-25-i*25,539,y-25-i*25)
 return y-35-n*25
def end():c.showPage()

y=page('MAKE ROOM FOR STRONGER.','A four-week learning and planning path')
y=para('Fat Loss & Strength Starter Guide',y,19,GREEN)
y=para('Understand the basics. Choose a starting routine. Learn the movements. Keep a useful record. Review what fits your life.',y,15,GREEN)
y=block('WHO THIS IS FOR','Adults aged 18-64 beginning or returning to ordinary fitness who want a structured way to learn and organize activity.',y)
y=block('WHAT YOU GET','Two learning routes, four weekly planning sheets, a meal-planning exercise, a filled record example, a review worksheet and clickable sources. No AI subscription is needed.',y)
y=block('WHAT THIS DOES NOT DO','This is not an individually prescribed exercise programme, a calorie plan or a promise of fat loss. It does not cover illness, injury, pregnancy, rehabilitation or special dietary needs. Seek suitable professional support when these affect activity choices.',y)
para('Original FitRooted explanations and worksheets. Sources were compared using AI-assisted editorial checks; no independent exercise-professional review or author endorsement is claimed.',y,10);end()
y=page('YOUR FOUR-WEEK MAP.','Read, choose, do, review')
for title,body in [('01 / Prepare and learn','Choose home or gym. Learn setup and technique before treating a movement as a workout. Use pages 4-5 to prepare your first appointment.'),('02 / Repeat a workable arrangement','Keep an appointment and preparation step that worked. Change one practical obstacle, not every part of your routine.'),('03 / Build a backup','Write a smaller, familiar activity option for a busy day. A missed session does not create a debt.'),('04 / Review and continue','Compare your own records. Keep, simplify or replace arrangements deliberately. Four weeks is a review interval, not a transformation deadline.')]:y=block(title,body,y)
para('Contents: choose your route (3); home and gym learning routes (4-5); first session record (6); consistency and next steps (7); food basics (8); weekly sheets (9-12); troubleshooting (13); next-month review (14); sources and scope (15-16).',y,10);end()
y=page('CHOOSE YOUR STARTING POINT.','No body measurements required')
for label in ['My practical aim (for example, learn a gym routine):','My route: home / gym / familiar outdoor activity','A realistic appointment and approximate time available:','Space and equipment I can actually use:','An activity I already know; a movement I need help learning:']:y=blanks(label,y)
para('Your choices organize learning. They do not determine safe weights, effort or an appropriate individual programme. Keep sensitive health information off shared worksheets.',y,10);end()
y=page('HOME: LEARN THE BASICS.','A first learning session, not a complete routine')
y=block('1 / Prepare','Clear a usable space. For chair examples, use a firm chair that will not roll or slide. Open the NHS illustrated Strength exercises page [2].',y)
y=block('2 / Inspect three examples','Sit-to-stand: rise from and return to a chair with control. Wall press-up: face a wall, bend the elbows to approach it and press away. Biceps curl: bend and lower the arm while keeping the upper arm near your side. Check the linked demonstration for setup and details [2].',y)
y=block('3 / Learn before adding demand','Choose an example you can understand and perform comfortably. The NHS sit-to-stand demonstration uses five repetitions; that is a source example, not your required dose. Do not infer suitable resistance or intensity from this workbook.',y)
y=block('4 / Record and ask','Write which example you learned, what you actually did and any technique question. Stop an attempt that causes pain or worrying symptoms and seek appropriate help. If a link fails, use the movement names above to find the original NHS page; do not guess unfamiliar technique.',y)
para('These three examples are a starting lesson, not a full-body workout. Before expanding, check that an appropriate routine covers legs, hips, back, chest, abdomen, shoulders and arms [1].',y,10);end()
y=page('GYM: MAKE YOUR FIRST VISIT.','An orientation route you can use independently')
for title,body in [('1 / Arrive with a short agenda','Ask where equipment induction happens, how to adjust seats and how to request help. Bring the questions below rather than guessing machine settings.'),('2 / Learn a lower-body and an upper-body example','Ask an instructor to demonstrate a suitable leg movement and a push or pull movement. Ask them to check setup and explain what muscles are involved. This guide does not choose a load or machine for your body.'),('3 / Map the whole routine','Write the movements you have been taught. Use the muscle-group checklist on page 4 to spot gaps, then ask your instructor how to complete the routine. A list of two machines alone is not a balanced programme.'),('4 / Decide the next appointment','Record equipment settings you were taught, your chosen routine and the next practical appointment. If equipment is occupied, use an already learned alternative or change the order; do not improvise an unfamiliar exercise.')]:y=block(title,body,y)
para('Original FitRooted orientation example applying the gradual-start and muscle-group guidance [1]. The gym must provide its own equipment instruction. These questions remain useful even without AI or internet access.',y,10);end()
y=page('A RECORD THAT HELPS.','Illustrative example - not a recommended workout')
for title,body in [('Plan','Tuesday after work: learn sit-to-stand at home using the source demonstration. Backup: read the setup instructions and prepare the space.'),('What happened','I read the demonstration and tried the movement. I recorded what I actually completed rather than ticking the whole appointment as a workout.'),('What I learned','The chair location was inconvenient. I will prepare a clearer space before the next appointment.'),('Next decision','Repeat the learning appointment. Keep the smaller preparation option if time disappears. Ask for technique help if I cannot follow the demonstration.')]:y=block(title,body,y)
y=blanks('My activity and what I actually completed:',y)
y=blanks('One setup question and my next arrangement:',y)
para('Notes are optional. Preparation is useful, but do not count it as completed exercise. Record facts without grading your body or inventing progress.',y,10);end()
y=page('MAKE IT EASIER TO REPEAT.','Adapt the arrangement; avoid punishment')
y=block('Use a cue you already have','BJ Fogg describes a small action attached to an existing routine, followed by immediate celebration [4]. FitRooted example: after putting away your work bag, put walking shoes by the door and acknowledge starting. Getting ready is not the walk itself.',y)
y=block('If you miss it','Check timing, location and difficulty. Move the appointment or shrink the starting action. There is no catch-up penalty in this guide.',y)
y=block('Before doing more','First ask: can I follow the movement, repeat the current arrangement and understand what I am changing? HHS advises gradual increases for inactive adults [1]. The calendar does not automatically trigger harder exercise.',y)
y=block('Make a considered change','If your current routine feels manageable and technique is understood, use appropriate instruction to decide whether to add time, repetitions or resistance. Change one element so your notes stay interpretable. Do not use this page to calculate individual training intensity.',y)
para('Fogg attribution is based on the author\'s public method pages, not a full reading or reproduction of Tiny Habits. No universal habit-formation timeline is promised.',y,10);end()
y=page('MAKE ORDINARY MEALS EASIER.','General food education; no calorie prescription')
y=para('The NHS Eatwell Guide describes balance across food groups over a day or week, not perfection at every meal. It includes fruit and vegetables, starchy foods, protein foods, dairy or alternatives, and small amounts of unsaturated oils [3].',y)
y=block('A shopping exercise','Choose two meals you already enjoy. List their ingredients, identify a missing food group you want to include, then buy only what you need. This is an organization example, not a nutritionally complete menu.',y)
y=block('An example you can adapt','For a rice-based meal, consider familiar vegetables and a protein food such as beans, tofu, eggs or fish. Choose options that suit your preferences and needs. No food is required by this workbook.',y)
y=blanks('Two familiar meals and what I already have:',y)
y=blanks('Ingredients to add to my next shopping list:',y)
para('Fat loss is not guaranteed by activity or a worksheet. This guide supplies no target weight, calorie deficit or supplement advice. For individual dietary or medical needs, seek appropriate qualified guidance.',y,10);end()
for week,theme in enumerate(['Prepare a first appointment','Repeat what worked','Make a busy-day backup','Choose what to keep'],1):
 y=page('WEEK '+str(week)+': YOUR ROUTINE.',theme)
 y=blanks('My chosen activity, appointment and smaller backup:',y,2)
 text('DAY',56,y,10,True);text('WHAT I CHOSE / ACTUALLY DID',110,y,10,True);text('DONE / MOVED / SKIPPED',365,y,9,True);y-=16
 for day in ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:
  text(day,56,y-22,10);c.setStrokeColor(LINE);c.line(56,y-37,539,y-37);y-=38
 y=blanks('What helped or got in the way?',y-22,1)
 y=blanks('One thing to repeat, simplify or ask about:',y,1)
 para('A blank or skipped day is information, not failure. Do not add compensatory sessions because a box is empty.',y,10);end()
y=page('WHEN THE PLAN GETS STUCK.','Practical questions and clear boundaries')
for title,body in [('I cannot keep the appointment','Move it to an event that actually repeats in your day. Prepare equipment beforehand. Try the smaller starting option before adding more reminders.'),('I do not have the same equipment','Choose an alternative you have already learned or get instruction. Do not assume two machines with similar names are interchangeable.'),('I cannot see a body change','Four weeks of planning does not establish a fat-loss result. Review what you actually did and what was sustainable. Do not react by extreme restriction or sudden extra exercise.'),('I do not understand the movement','Use the source demonstration or suitable instruction. Written summaries are not enough to judge your technique.'),('Something hurts or feels worrying','Stop the attempt and seek appropriate professional help. FitRooted cannot diagnose symptoms, clear a return to exercise or give treatment advice.')]:y=block(title,body,y)
end()
y=page('KEEP WHAT WORKS.','Choose the next month without starting over')
for label in ['An arrangement I repeated successfully:','A movement I now understand; a question still open:','One activity or appointment I want to keep:','One thing to simplify; my busy-day alternative:','My next review date:']:y=blanks(label,y)
para('You can repeat these worksheets. No subscription or new purchase is needed to reuse this version. Optional AI follow-up is separate and is not required to understand the guide.',y,10);end()
y=page('CHECK THE SOURCES.','Original explanations; exact links to supporting material')
sources=[('[1] U.S. Department of Health and Human Services','Physical Activity Guidelines for Americans, 2nd edition (2018), Chapter 4, pp. 56-62: adult activity types, muscle groups and gradual starts. Government guideline handbook; no copied pages or photographs.','https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf'),('[2] NHS','Strength exercises, reviewed 28 February 2024. Sections: chair setup, sit-to-stand, wall press-up and biceps curls. Linked demonstrations remain on the NHS website.','https://www.nhs.uk/live-well/exercise/strength-exercises/'),('[3] NHS','The Eatwell Guide. Sections: introduction, food groups and combination foods. Supports general food-group explanations, not an individual diet.','https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/')]
for title,note,url in sources:
 y=block(title,note,y);text('Open original source',56,y,10,True);c.linkURL(url,(56,y-3,210,y+12),relative=0);y=para(url.replace('/','/ '),y-20,8)-15
para('Links checked 7 September 2026. Source checking is not a professional review of this guide or an endorsement of FitRooted.',y,10);end()
y=page('METHOD, VERSION & SUPPORT.','Know what is evidence and what is our example')
y=block('[4] BJ Fogg / Tiny Habits','Public pages: Design Your Habits; Find a Good Spot; Rewire Your Brain. These support attribution of tiny actions, anchors and immediate celebration. The workbook layouts and exercise applications are original FitRooted examples.',y)
for url in ['https://tinyhabits.com/design/','https://tinyhabits.com/good-spot/','https://tinyhabits.com/rewire/']:
 text(url,56,y,10);c.linkURL(url,(56,y-3,450,y+12),relative=0);y-=27
y-=12
y=block('Version 1.0 / 7 September 2026','16 pages. English. A4 with generous margins; use Fit to page for Letter printing. No copied book chapters, publisher worksheets or unlicensed photographs. No original book file was uploaded to produce this guide.',y)
y=block('Review status','AI-assisted editorial source comparison only. No independent professional review is claimed. This version is a review candidate and is not enabled for live sale. A qualified review of movement guidance and the final commercial terms remains a release dependency.',y)
y=block('Support and corrections','Email hello@fitrooted.com with the guide version and page number. Do not include medical records. Purchased-file access, refund requests and download renewals are handled through your account when purchasing is enabled.',y)
para('The sources support the labelled factual explanations. The four-week order, worksheets, gym questions and meal-planning prompts are editorial applications; they are not validated treatment or weight-loss protocols.',y,10);end()
c.save()
reader=PdfReader(FULL); assert len(reader.pages)==16
sample=PdfWriter()
for i in [0,1,2,3,14,15]:sample.add_page(reader.pages[i])
PUBLIC=ROOT/'public/downloads/fitrooted-starter-guide-sample.pdf';PUBLIC.parent.mkdir(parents=True,exist_ok=True)
with PUBLIC.open('wb') as f:sample.write(f)
payload=FULL.read_bytes();digest=hashlib.sha256(payload).hexdigest()
(ROOT/'lib/starter-pdf-private.mjs').write_text('// SERVER ONLY: imported exclusively by the authenticated commerce handler.\nexport const starterPdfBase64='+json.dumps(base64.b64encode(payload).decode())+';\n',encoding='utf8')
(ROOT/'lib/starter-product.mjs').write_text('export const starterProduct='+json.dumps({'sku':'starter-v1','title':'Fat Loss & Strength Starter Guide','version':'1.0','pages':16,'sample_pages':6,'language':'English','format':'PDF','published_at':'2026-09-07','amount_cents':900,'currency':'usd','filename':FULL.name,'sha256':digest,'bytes':len(payload),'sample_url':'/downloads/fitrooted-starter-guide-sample.pdf','review_status':'editorial_candidate'},indent=2)+';\n',encoding='utf8')
print(json.dumps({'pages':16,'sample_pages':6,'bytes':len(payload),'sha256':digest}))
