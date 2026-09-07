"""Build the free, static printable editorial sample. No personal data or paid entitlement."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import simpleSplit

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public' / 'downloads' / 'fitrooted-starter-sample.pdf'
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
W, H = 595.28, 841.89
GREEN = HexColor('#073e32')
LIME = HexColor('#d0ed44')
GRAY = HexColor('#53625c')
LINE = HexColor('#ccd5cf')
c = canvas.Canvas(str(OUTPUT), pagesize=(W, H), pageCompression=1)
c.setTitle('FitRooted - Start Strong: Four-Week Habit Workbook - Free Editorial Sample')
c.setAuthor('FitRooted')
c.setSubject('General education and printable activity organization; independent editorial review pending')

def text(value, x, y, size=11, color=GREEN, bold=False):
    c.setFillColor(color)
    c.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    c.drawString(x, y, value)

def paragraph(value, y, size=11, width=491, color=GRAY, leading=16):
    for line in simpleSplit(value, 'Helvetica', size, width):
        text(line, 52, y, size, color)
        y -= leading
    return y - 12

def page(number, title, subtitle):
    text('FitRooted', 52, H - 46, 17, bold=True)
    text('FREE EDITORIAL SAMPLE', 341, H - 45, 9, color=GRAY)
    c.setStrokeColor(LINE)
    c.line(52, H - 60, W - 52, H - 60)
    text(title, 52, H - 108, 25, bold=True)
    paragraph(subtitle, H - 135)
    c.setStrokeColor(LINE)
    c.line(52, 54, W - 52, 54)
    text('General education | Keep your notes private | fitrooted.com', 52, 36, 8, GRAY)
    text(f'{number} / 8', W - 78, 36, 8, GRAY)

def lines(label, y, count=2):
    text(label, 52, y, 11, bold=True)
    for i in range(count):
        c.setStrokeColor(LINE)
        c.line(52, y - 26 - i * 26, W - 52, y - 26 - i * 26)
    return y - count * 26 - 28

page(1, 'START STRONG.', 'Four weeks to organize a routine that fits your real life.')
c.setFillColor(LIME)
c.rect(52, 584, W - 104, 65, stroke=0, fill=1)
text('YOUR LIFE. YOUR STARTING POINT.', 70, 609, 16, bold=True)
y = 546
for title, copy in [
    ('PLAN', 'Choose familiar activities, realistic appointments and smaller backup options.'),
    ('RECORD', 'Keep a short record of what you chose to do. No weight, measurements or health history needed.'),
    ('REVIEW', 'Notice which arrangements worked. Repeat or simplify instead of chasing a perfect score.'),
]:
    text(title, 52, y, 14, bold=True)
    y = paragraph(copy, y - 25) - 14
paragraph('This is a free editorial sample, not the paid guide. It is a printable planning tool for adults, not a prescribed four-week training programme or a promise of fat loss. Independent editorial review is pending.', 243)
paragraph('FitRooted does not provide medical advice. This sample does not cover illness, injury, pregnancy, treatment, medication or individual dietary needs. Seek appropriate professional guidance when those affect your activity choices.', 148, size=10, leading=14)
c.showPage()

page(2, 'MAKE YOUR FIRST PLAN.', 'Choose your own activities and timing. This page organizes decisions; it does not prescribe effort.')
y = 647
y = paragraph('Public guidance includes aerobic and muscle-strengthening activity [1]. Starting small and building gradually is an accepted approach [2]. The blank sheets do not require a fixed weekly increase.', y)
y = lines('One familiar activity I would like to make time for:', y - 6)
y = lines('Where and when it fits; what I need ready:', y)
y = lines('My smaller backup option for a busy day:', y)
y = lines('A question for a qualified instructor about unfamiliar technique:', y)
paragraph('No catch-up sessions are required by this workbook. Do not use it to decide whether exercise is suitable for a health condition, or to push through pain or worrying symptoms. Keep personal health information out of online notes.', 163, size=10, leading=14)
c.showPage()

themes = [
    ('FIND A STARTING POINT.', 'Book a realistic activity appointment and decide what to prepare.'),
    ('MAKE IT EASIER TO REPEAT.', 'Keep an arrangement that worked, or change the time and preparation.'),
    ('PLAN FOR A BUSY DAY.', 'Choose a backup you can use when your original appointment no longer fits.'),
    ('KEEP WHAT WORKS.', 'Review your arrangements and choose what you want to carry into next month.'),
]
for week, (heading, prompt) in enumerate(themes, 1):
    page(week + 2, f'WEEK {week}: YOUR ROUTINE.', prompt)
    text(heading, 52, 652, 13, bold=True)
    lines('My chosen activity, timing and backup:', 622, 2)
    top = 521
    widths = [43, 189, 81, 178]
    headers = ['Day', 'Activity I chose / did', 'Time (opt.)', 'Done / moved / skipped']
    x = 52
    c.setFillColor(GREEN)
    c.rect(52, top - 31, 491, 31, fill=1, stroke=0)
    for label, width in zip(headers, widths):
        text(label, x + 7, top - 20, 9, white, True)
        x += width
    for row, day in enumerate(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']):
        y = top - 31 - row * 39
        text(day, 59, y - 24, 10)
        c.setStrokeColor(LINE)
        c.line(52, y - 39, 543, y - 39)
    y = lines('What made this week easier or harder?', 187, 1)
    lines('One thing to repeat or simplify next week:', y, 1)
    c.showPage()

page(7, 'LOOK BACK. CHOOSE NEXT.', 'Your notes describe a routine, not a body score or a prediction of results.')
y = 649
for label in ['An appointment or preparation step that worked:', 'Something I want to simplify:', 'An activity I enjoyed or want to learn more about:', 'One arrangement I choose to keep next month:']:
    y = lines(label, y, 2)
paragraph('Optional everyday-meal planning: choose two familiar meals, list ingredients you already have, and write only the missing ingredients on your shopping list. General food-group balance can be considered across a day or week [3]. This is not a calorie target or individual meal plan.', 195, size=10, leading=14)
paragraph('Optional cultural interest: tai chi is a Chinese movement tradition described through slow movements, postures and controlled breathing [4]. Learning about a practice does not establish a treatment claim. Seek suitable instruction for unfamiliar movement.', 112, size=10, leading=14)
c.showPage()

page(8, 'SOURCES & SCOPE.', 'Sources accessed 7 September 2026. Source access is not independent professional review.')
y = 648
sources = [
    ('1', 'CDC - What Counts as Physical Activity for Adults', 'Aerobic activity; muscle strengthening. Supports the mix of activity types.', 'https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html'),
    ('2', 'HHS / ODPHP - Physical Activity Guidelines Questions & Answers', 'Starting small and building activity. Does not validate this workbook as a training protocol.', 'https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/about-physical-activity-guidelines/questions-answers'),
    ('3', 'NHS - The Eatwell Guide', 'Introduction and combination foods. General food-group education only.', 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/'),
    ('4', 'NCCIH - Tai Chi: What You Need To Know', 'What is tai chi? Cultural description only; no treatment findings reproduced.', 'https://www.nccih.nih.gov/health/tai-chi-what-you-need-to-know'),
]
for number, title, note, url in sources:
    y = paragraph(f'[{number}] {title}', y, size=11, color=GREEN)
    y = paragraph(note, y + 3, size=10, leading=14)
    url_y = y + 3
    # Add visual break opportunities; link annotation retains the exact URL.
    y = paragraph(url.replace('/', '/ '), url_y, size=8, leading=11)
    c.linkURL(url, (52, y + 10, 543, url_y + 10), relative=0, thickness=0)
    y -= 7
paragraph('The planning prompts, weekly layout and examples are original FitRooted editorial material. No commercial book text, illustrations or proprietary training programme has been reproduced. No book-level review is claimed.', y - 3, size=10, leading=14)
c.save()
print(OUTPUT)
