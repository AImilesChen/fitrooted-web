from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
import subprocess
from pypdf import PdfReader

out=Path('../FitRooted-内容首批样稿/output/pdf'); out.mkdir(parents=True,exist_ok=True)
pdf=out/'FitRooted-starting-point-workbook-draft.pdf'
c=canvas.Canvas(str(pdf),pagesize=(595,842))
c.setTitle('FitRooted - Your starting point - Editorial draft')
green=HexColor('#073F32'); lime=HexColor('#CDEA45')
def page(n,title,subtitle):
    c.setFillColor(green); c.setFont('Helvetica-Bold',15); c.drawString(44,794,'FitRooted')
    c.setFont('Helvetica',9); c.drawRightString(551,796,'EDITORIAL DRAFT / NOT FOR SALE')
    c.setFillColor(lime);c.rect(44,726,507,39,fill=1,stroke=0)
    c.setFillColor(green);c.setFont('Helvetica-Bold',22);c.drawString(56,738,title)
    c.setFont('Helvetica',11);c.drawString(44,702,subtitle)
    c.setFont('Helvetica',9);c.drawString(44,32,'Original planning worksheets | General education | September 2026')
    c.drawRightString(551,32,str(n))
def lines(y,text,size=12):
    c.setFillColor(green); c.setFont('Helvetica',size)
    for line in text.split('\n'):c.drawString(44,y,line);y-=20
    return y
def fields(y,items):
    for label in items:
        c.setFont('Helvetica-Bold',12);c.drawString(44,y,label)
        c.setStrokeColor(HexColor('#B7C8BF'));c.line(44,y-34,551,y-34);y-=86
page(1,'YOUR STARTING POINT','Make room for stronger. Start with the life you have.')
lines(653,'This workbook helps you prepare questions and record a manageable week.\nIt does not prescribe exercises, calorie targets or a weight-loss deadline.\nThe worksheets are FitRooted editorial tools, not a reproduced book program.')
fields(546,['What would I like to understand or feel more confident about?', 'How much time can I realistically set aside?', 'What equipment or spaces can I access?', 'What might make it harder to begin?'])
c.showPage()
page(2,'BUILD ONE REPEATABLE STEP','A planning exercise, not a personalized training prescription.')
lines(653,'Public activity guidance includes muscle-strengthening on at least two days\neach week for adults. Inactive adults can begin with small amounts and build\nup gradually. The guideline is a population target, not a starting workout. [1]\n\nUse the prompts below to plan a step that fits your current circumstances.\nIf health conditions affect activity, seek advice appropriate to your situation.')
fields(482,['My chosen activity or learning step', 'When and where I will do it', 'A smaller alternative if that plan becomes difficult', 'A question I want answered before changing my routine'])
c.showPage()
page(3,'YOUR WEEK, ON ONE PAGE','Record what happened. Leave space for context.')
lines(653,'Habit change can involve setbacks. Planning for obstacles and tracking\nprogress can help you work through the process. [2]\nUse this original log to notice what is practical for you.')
for i,label in enumerate(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']):
    y=548-i*52;c.setFont('Helvetica-Bold',11);c.drawString(44,y,label)
    c.setFont('Helvetica',10);c.drawString(132,y,'Activity / time / what helped or got in the way:')
    c.setStrokeColor(HexColor('#B7C8BF'));c.line(132,y-24,551,y-24)
lines(144,'Reflection: What would make next week easier?',12)
c.line(44,97,551,97);c.showPage()
page(4,'CHECK BEFORE YOU CHANGE','Turn observations into useful questions.')
fields(644,['What felt manageable this week?', 'What would I like to repeat?', 'What needs a simpler option or more explanation?', 'What question would I bring to FitRooted AI?'])
lines(270,'Example question structure:\n"I have [available time] and [equipment]. I tried [activity].\nI found [obstacle]. What should I understand before I change my plan?"\n\nAI access is planned separately. This PDF does not include AI access.\nDo not enter sensitive health details unless the live service explains its\nprivacy choices and you have decided what you want to share.',11)
c.showPage()
page(5,'SOURCES & EDITORIAL STATUS','Read the evidence separately from the worksheet design.')
lines(650,'[1] U.S. Department of Health and Human Services\nTop 10 Things to Know About the Second Edition of the\nPhysical Activity Guidelines for Americans. Items 2 and 3.',11)
url1='https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines/top-10-things-know'
c.setFont('Helvetica-Bold',11);c.drawString(44,579,'Open the official activity guidance');c.linkURL(url1,(44,576,300,592))
lines(537,'[2] National Institute of Diabetes and Digestive and Kidney Diseases\nChanging Your Habits for Better Health. Sections on planning,\naction, roadblocks and maintaining changes.',11)
url2='https://www.niddk.nih.gov/health-information/diet-nutrition/changing-habits-better-health'
c.setFont('Helvetica-Bold',11);c.drawString(44,466,'Open the official habit-change guidance');c.linkURL(url2,(44,463,310,479))
lines(417,'Sources checked: 7 September 2026.\n\nThe worksheets and question prompts are original editorial suggestions.\nThey have not been tested as a clinical or weight-loss intervention.\n\nNo book chapter or page is cited in this draft. Publisher descriptions alone\ndo not verify a book-based claim. Book-level checks, content review and\nfinal product scope remain outstanding.\n\nThis is a short planning sample, not the advertised four-week starter guide.\nIt is not ready for sale or for inclusion as verified AI knowledge.',11)
c.showPage();c.save()
assert len(PdfReader(pdf).pages)==5
subprocess.run(['pdftoppm','-scale-to','842','-png',str(pdf),str(out/'review')],check=True)
print(str(pdf.resolve()))
