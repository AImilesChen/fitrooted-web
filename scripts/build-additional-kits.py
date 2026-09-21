from __future__ import annotations

import hashlib
import json
import os
import subprocess
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4, LETTER, landscape
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter


ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / "product-assets" / "private"
PREVIEWS = ROOT / "public" / "images" / "shop"
CONTENT = ROOT / "content" / "products"
QA = ROOT / "tmp" / "pdfs" / "additional-kits"

INK = HexColor("#123D33")
MUTED = HexColor("#526A63")
LIME = HexColor("#C8E94C")
MINT = HexColor("#EAF1E8")
CREAM = HexColor("#F5F0E6")
LINE = HexColor("#B8C8C1")
WHITE = white

SOURCES = [
    {
        "id": "hhs-guidelines",
        "title": "Physical Activity Guidelines for Americans, 2nd edition",
        "publisher": "U.S. Department of Health and Human Services",
        "url": "https://health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf",
        "supports": "General adult aerobic and muscle-strengthening guidance, gradual progression and activity benefits.",
    },
    {
        "id": "cdc-activity",
        "title": "What Counts as Physical Activity for Adults",
        "publisher": "Centers for Disease Control and Prevention",
        "url": "https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html",
        "supports": "Examples of aerobic intensity and muscle-strengthening activity for adults.",
    },
    {
        "id": "nhs-strength",
        "title": "How to improve your strength and flexibility",
        "publisher": "NHS",
        "url": "https://www.nhs.uk/live-well/exercise/how-to-improve-strength-flexibility/",
        "supports": "General descriptions of strengthening activity and examples for adults.",
    },
]


def wrap(text: str, font: str, size: float, width: float) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if current and stringWidth(candidate, font, size) > width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return lines


def draw_wrapped(c: canvas.Canvas, text: str, x: float, y: float, width: float, *, font="Helvetica", size=10.5, leading=15, color=INK, max_lines=None) -> float:
    c.setFont(font, size)
    c.setFillColor(color)
    lines = wrap(text, font, size, width)
    if max_lines:
        lines = lines[:max_lines]
    for line in lines:
        c.drawString(x, y, line)
        y -= leading
    return y


def draw_header(c: canvas.Canvas, product: dict, title: str, eyebrow: str, page: int, total: int, size=A4, ink_saver=False) -> float:
    w, h = size
    c.setFillColor(WHITE if ink_saver else CREAM)
    c.rect(0, 0, w, h, fill=1, stroke=0)
    c.setFillColor(INK)
    if ink_saver:
        c.rect(0, h - 8, w, 2, fill=1, stroke=0)
    else:
        c.rect(0, h - 14, w, 14, fill=1, stroke=0)
    c.setFont("Helvetica-Bold", 8)
    c.setFillColor(MUTED)
    c.drawString(42, h - 43, eyebrow.upper())
    c.setFillColor(LIME)
    c.rect(42, h - 58, 64, 5, fill=1, stroke=0)
    title_size = 25 if len(title) < 34 else 21
    c.setFont("Helvetica-Bold", title_size)
    c.setFillColor(INK)
    yy = h - 90
    for line in wrap(title, "Helvetica-Bold", title_size, w - 84):
        c.drawString(42, yy, line)
        yy -= title_size + 5
    c.setStrokeColor(LINE)
    c.line(42, 35, w - 42, 35)
    c.setFont("Helvetica", 8)
    c.setFillColor(MUTED)
    c.drawString(42, 21, f"FitRooted · {product['title']} · Version 1.0")
    c.drawRightString(w - 42, 21, f"{page} / {total}")
    return yy - 12


def draw_card(c: canvas.Canvas, x: float, y: float, w: float, heading: str, body: str, *, fill=MINT, height=104, number=None) -> float:
    c.setFillColor(fill)
    c.setStrokeColor(LINE)
    c.roundRect(x, y - height, w, height, 5, fill=1, stroke=1)
    if number:
        c.setFillColor(LIME)
        c.circle(x + 19, y - 22, 12, fill=1, stroke=0)
        c.setFont("Helvetica-Bold", 10)
        c.setFillColor(INK)
        c.drawCentredString(x + 19, y - 25, str(number))
        hx = x + 38
    else:
        hx = x + 14
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(INK)
    heading_lines = wrap(heading, "Helvetica-Bold", 11, w - (hx - x) - 14)[:2]
    heading_y = y - 25
    for line in heading_lines:
        c.drawString(hx, heading_y, line)
        heading_y -= 14
    draw_wrapped(c, body, x + 14, heading_y - 8, w - 28, size=9.4, leading=13.5, color=MUTED, max_lines=6)
    return y - height


def draw_prompt(c: canvas.Canvas, x: float, y: float, w: float, label: str, lines=3, field_name=None) -> float:
    c.setFont("Helvetica-Bold", 10)
    c.setFillColor(INK)
    c.drawString(x, y, label)
    y -= 18
    field_top = y + 8
    c.setStrokeColor(LINE)
    for _ in range(lines):
        c.line(x, y, x + w, y)
        y -= 22
    if field_name:
        c.acroForm.textfield(
            name=field_name,
            tooltip=label,
            x=x,
            y=y + 8,
            width=w,
            height=max(20, field_top - y),
            borderWidth=0.6,
            borderColor=LINE,
            fillColor=WHITE,
            textColor=INK,
            fontName="Helvetica",
            fontSize=9,
            fieldFlags="multiline",
        )
    return y


def page(c: canvas.Canvas, product: dict, spec: dict, p: int, total: int, page_size=A4, field_prefix="field", ink_saver=False):
    w, h = page_size
    y = draw_header(c, product, spec["title"], spec.get("eyebrow", spec.get("kind", "PRACTICAL TOOL")), p, total, page_size, ink_saver)
    if spec.get("lead"):
        y = draw_wrapped(c, spec["lead"], 42, y, w - 84, size=11.5, leading=17, color=MUTED, max_lines=4) - 10
    kind = spec.get("kind", "cards")
    if kind == "cover":
        c.setFillColor(INK)
        c.roundRect(42, 145, w - 84, 430, 10, fill=1, stroke=0)
        c.setStrokeColor(LIME)
        c.setLineWidth(10)
        c.circle(w - 112, 492, 48, fill=0, stroke=1)
        c.setFont("Helvetica-Bold", 13)
        c.setFillColor(WHITE)
        c.drawString(68, 535, spec.get("cover_label", "GUIDE + WORKSHEETS + TRACKER"))
        c.setFont("Helvetica-Bold", 34)
        cy = 470
        for line in wrap(spec["cover_title"], "Helvetica-Bold", 34, w - 205):
            c.drawString(68, cy, line)
            cy -= 44
        c.setFont("Helvetica", 15)
        for line in wrap(spec["cover_subtitle"], "Helvetica", 15, w - 170):
            c.drawString(68, cy - 8, line)
            cy -= 23
        c.setFillColor(WHITE)
        c.setFont("Helvetica-Bold", 11)
        c.drawString(68, 185, "General education and planning tools for adults · English · Version 1.0")
    elif kind == "cards":
        cards = spec.get("cards", [])
        # Three-card teaching pages read better as one balanced column. This
        # avoids a visually stranded third card and gives each idea enough
        # room to feel intentional rather than like page-count padding.
        cols = 2 if len(cards) >= 4 else 1
        gap = 14
        cw = (w - 84 - (cols - 1) * gap) / cols
        rows = max(1, (len(cards) + cols - 1) // cols)
        max_height = 150 if cols == 1 else 116
        ch = min(max_height, max(92, (y - 62 - 45) / rows - 12))
        for i, card in enumerate(cards):
            col, row = i % cols, i // cols
            xx = 42 + col * (cw + gap)
            yy = y - row * (ch + 12)
            draw_card(c, xx, yy, cw, card[0], card[1], fill=WHITE if ink_saver else (MINT if (i + row) % 2 == 0 else WHITE), height=ch, number=i + 1 if spec.get("numbered") else None)
            if len(card) > 2 and card[2]:
                c.linkURL(card[2], (xx, yy - ch, xx + cw, yy), relative=0)
    elif kind == "worksheet":
        if spec.get("example"):
            y = draw_card(c, 42, y, w - 84, "Worked example", spec["example"], fill=MINT, height=82) - 20
        for prompt_index, (label, lines) in enumerate(spec.get("prompts", []), 1):
            y = draw_prompt(c, 42, y, w - 84, label, lines, f"{field_prefix}-prompt-{prompt_index}")
            y -= 10
    elif kind == "table":
        rows = spec.get("rows", [])
        headers = spec.get("headers", ["Decision", "Your note"])
        widths = spec.get("widths", [0.38, 0.62])
        usable = w - 84
        xs = [42]
        for part in widths:
            xs.append(xs[-1] + usable * part)
        rh = spec.get("row_height", 54)
        c.setFillColor(INK)
        c.rect(42, y - 30, usable, 30, fill=1, stroke=0)
        c.setFillColor(WHITE)
        c.setFont("Helvetica-Bold", 9)
        for i, head in enumerate(headers):
            c.drawString(xs[i] + 8, y - 20, head)
        y -= 30
        for ri, row in enumerate(rows):
            c.setFillColor(WHITE if ink_saver else (WHITE if ri % 2 else MINT))
            c.setStrokeColor(LINE)
            c.rect(42, y - rh, usable, rh, fill=1, stroke=1)
            for i, value in enumerate(row):
                draw_wrapped(c, str(value), xs[i] + 8, y - 16, xs[i + 1] - xs[i] - 16, size=8.5, leading=11, max_lines=4)
                if not str(value).strip():
                    c.acroForm.textfield(
                        name=f"{field_prefix}-row-{ri + 1}-col-{i + 1}",
                        tooltip=headers[i],
                        x=xs[i] + 4,
                        y=y - rh + 4,
                        width=xs[i + 1] - xs[i] - 8,
                        height=rh - 8,
                        borderWidth=0,
                        fillColor=WHITE,
                        textColor=INK,
                        fontName="Helvetica",
                        fontSize=8,
                        fieldFlags="multiline",
                    )
            y -= rh
    elif kind == "sources":
        y = draw_wrapped(c, "These references support the general knowledge in this Kit. Worksheets, examples and planning prompts are FitRooted applications; no source endorses this product.", 42, y, w - 84, size=10.5, leading=15, color=MUTED) - 18
        for source in SOURCES:
            y = draw_card(c, 42, y, w - 84, f"{source['publisher']} · {source['title']}", source["supports"], fill=WHITE, height=92) - 8
            c.setFont("Helvetica", 7.5)
            c.setFillColor(MUTED)
            url = source["url"]
            shown = url if len(url) < 82 else url[:79] + "..."
            c.drawString(56, y + 24, shown)
            c.linkURL(url, (56, y + 18, w - 56, y + 32), relative=0)
    c.showPage()


def make_pdf(product: dict, file_spec: dict) -> dict:
    target_dir = PRIVATE / product["id"] / "1.0"
    target_dir.mkdir(parents=True, exist_ok=True)
    path = target_dir / file_spec["filename"]
    page_size = landscape(A4) if file_spec.get("landscape") else A4
    c = canvas.Canvas(str(path), pagesize=page_size, pageCompression=1)
    c.setTitle(f"{product['title']} - {file_spec['title']}")
    c.setAuthor("FitRooted")
    c.setSubject(file_spec["purpose"])
    total = len(file_spec["pages"])
    for i, spec in enumerate(file_spec["pages"], 1):
        page(c, product, spec, i, total, page_size, f"{file_spec['id']}-page-{i}")
    c.save()
    data = path.read_bytes()
    return {
        "id": file_spec["id"], "role": file_spec["role"], "title": file_spec["title"],
        "format": "PDF", "pages": total, "filename": file_spec["filename"],
        "purpose": file_spec["purpose"],
        "deliveryStatus": "ready", "public": False,
        "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
    }


def make_complete_edition(product: dict, files: list[dict]) -> dict:
    target_dir = PRIVATE / product["id"] / "1.0"
    filename = f"{product['id']}-complete-edition-v1.pdf"
    path = target_dir / filename
    writer = PdfWriter()
    total = 0
    for file in files:
        if file["format"] != "PDF" or file["role"] == "complete_edition":
            continue
        source = target_dir / file["filename"]
        reader = PdfReader(source)
        writer.append(reader, outline_item=file["title"], import_outline=False)
        total += len(reader.pages)
    writer.add_metadata({
        "/Title": f"{product['title']} - Complete Edition",
        "/Author": "FitRooted",
        "/Subject": "One bookmarked file containing the complete customer edition.",
    })
    with path.open("wb") as output:
        writer.write(output)
    data = path.read_bytes()
    return {
        "id": f"{product['id']}-complete",
        "role": "complete_edition",
        "title": "Complete Edition",
        "format": "PDF",
        "pages": total,
        "filename": filename,
        "purpose": "Open every guide and working tool from one bookmarked PDF while retaining the separate print files.",
        "deliveryStatus": "ready",
        "public": False,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
    }


def make_letter_print_pack(product: dict, file_specs: list[dict]) -> dict:
    pages = [
        cards("US Letter print pack", "Print only the working pages you need. This edition uses a white background and keeps plans separate from actual records.", [("Print", "Use US Letter paper at 100% scale."), ("Write", "Complete only the fields needed for the current decision."), ("Record", "Enter actual activity separately from plans."), ("Review", "Finish with one written keep or change decision.")]),
    ]
    for file_spec in file_specs:
        for spec in file_spec["pages"]:
            if spec.get("kind") in {"worksheet", "table"}:
                pages.append(spec)
    filename = f"{product['id']}-us-letter-print-pack-v1.pdf"
    path = PRIVATE / product["id"] / "1.0" / filename
    c = canvas.Canvas(str(path), pagesize=LETTER, pageCompression=1)
    c.setTitle(f"{product['title']} - US Letter Print Pack")
    c.setAuthor("FitRooted")
    for index, spec in enumerate(pages, 1):
        page(c, product, spec, index, len(pages), LETTER, f"{product['id']}-letter-{index}", True)
    c.save()
    data = path.read_bytes()
    return {
        "id": f"{product['id']}-letter-print-pack",
        "role": "print_pack",
        "title": "US Letter Ink-Saver Print Pack",
        "format": "PDF",
        "pages": len(pages),
        "filename": filename,
        "purpose": "Print the working pages on US Letter paper with a white, lower-ink background.",
        "deliveryStatus": "ready",
        "public": False,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
    }


def cover(title, subtitle, label="GUIDE + WORKSHEETS + TRACKER"):
    return {"kind": "cover", "title": title, "cover_title": title, "cover_subtitle": subtitle, "cover_label": label}


def cards(title, lead, rows, eyebrow="LEARN AND DECIDE", numbered=False):
    return {"kind": "cards", "title": title, "lead": lead, "cards": rows, "eyebrow": eyebrow, "numbered": numbered}


def worksheet(title, prompts, lead="Write only what helps you make the next decision.", example=None):
    return {"kind": "worksheet", "title": title, "lead": lead, "prompts": prompts, "example": example, "eyebrow": "YOUR WORKING PAGE"}


def table(title, headers, rows, lead="Use this page as a working record, not a performance score.", widths=None, row_height=54):
    return {"kind": "table", "title": title, "lead": lead, "headers": headers, "rows": rows, "widths": widths or [1 / len(headers)] * len(headers), "row_height": row_height, "eyebrow": "PRACTICAL TOOL"}


def sources_page():
    return {"kind": "sources", "title": "Sources you can check", "eyebrow": "COMPACT REFERENCE REGISTER"}


def weekly_pages(prefix: str, count: int, prompts):
    return [worksheet(f"{prefix} {i}", prompts, lead="Plan, record and review one defined period at a time.") for i in range(1, count + 1)]


strength = {
    "id": "beginner-strength-kit", "title": "Beginner Strength Kit", "price": 1200,
    "bestFor": "Adults beginning or returning to strength training who want to learn before building a routine.",
    "summary": "A practical learning system for choosing a setting, understanding movement categories and reviewing early strength practice.",
}

strength["sections"] = [
    {"id": "strength-basics", "title": "Strength basics", "purpose": "Understand what muscle-strengthening activity means and how it differs from a list of exercises.", "knowledge": ["begin-strength-training"], "sourceIds": ["hhs-guidelines", "cdc-activity"]},
    {"id": "movement-categories", "title": "Movement categories", "purpose": "Use squat, hinge, push, pull and carry as learning labels, not a complete prescription.", "knowledge": ["begin-strength-training", "home-equipment"], "sourceIds": ["nhs-strength"]},
    {"id": "home-or-gym", "title": "Home or gym", "purpose": "Choose a workable learning environment without treating equipment as progress.", "knowledge": ["home-equipment"], "sourceIds": ["cdc-activity"]},
    {"id": "progress-and-review", "title": "Progress and review", "purpose": "Record sessions and change one variable only after reviewing what happened.", "knowledge": ["two-days-a-week"], "sourceIds": ["hhs-guidelines"]},
]

strength["files"] = [
    {"id": "strength-start-here", "role": "start_here", "title": "Start Here", "filename": "beginner-strength-kit-start-here-v1.pdf", "purpose": "Choose the shortest useful route through the Beginner Strength Kit.", "pages": [
        cover("Beginner Strength Kit", "Learn the basics, choose a setting and build a reviewable first structure."),
        cards("What each file is for", "Open one file for the decision in front of you.", [("Core Guide", "Understand strength, movement categories, settings, equipment and progression."), ("Starter Workbook", "Choose what to learn first and name confidence barriers."), ("Home and gym sheets", "Prepare a practical first visit or first home session."), ("Learning log", "Record what you practised and what still needs instruction."), ("Planner and review", "Schedule a realistic week and review the result."), ("Knowledge Map", "Choose the next checked FitRooted answer to read.")]),
        cards("Your first 20 minutes", "Finish with one written next step.", [("1 · Read", "Open Core Guide pages 2-5 and learn the scope."), ("2 · Choose", "Use the Workbook to select home, gym or an undecided comparison."), ("3 · Prepare", "Complete one starter sheet. Do not buy equipment without a reason."), ("4 · Schedule", "Put one learning appointment into the Planner.")], numbered=True),
        cards("Choose your route", "Start from your current situation.", [("New to all strength work", "Read the basics, choose one setting and seek instruction for unfamiliar equipment."), ("Returning after time away", "Review what changed, choose a smaller starting appointment and record it."), ("Home with little equipment", "Use movement learning and space checks before deciding whether to add resistance."), ("Gym but uncertain", "Use the gym sheet to prepare questions for an induction or qualified instructor.")]),
        worksheet("Your first seven days", [("One movement category I want to understand", 2), ("Where I will learn it", 2), ("Instruction or equipment I may need", 2), ("Date I will review the learning log", 2)], lead="This is a learning plan, not an individual training prescription."),
    ]},
    {"id": "strength-core-guide", "role": "guide", "title": "Core Guide", "filename": "beginner-strength-kit-core-guide-v1.pdf", "purpose": "Explain beginner strength foundations and convert them into safe learning decisions.", "pages": [
        cover("Strength foundations", "A concise guide to learning, choosing and reviewing before adding complexity.", "18-PAGE CORE GUIDE"),
        cards("How to use this Guide", "Read the pages connected to your next decision.", [("Understand", "Learn what strength activity means in general guidance."), ("Choose", "Select a setting and a movement to learn."), ("Prepare", "Identify instruction, space and equipment needs."), ("Review", "Use records before changing the plan.")]),
        cards("Scope and individual help", "This Kit provides general education, not assessment.", [("Use the Kit for", "Questions, planning, records, equipment decisions and conversations with an instructor."), ("Seek individual help for", "Pain, injury, pregnancy-specific questions, medical restrictions, balance concerns or unfamiliar equipment."), ("Stop and reassess", "Do not use a worksheet to push through symptoms or replace qualified instruction.")]),
        cards("What counts as strength activity?", "Public guidance describes activity that makes muscles work harder than usual.", [("Muscle groups", "Guidance refers to the body areas trained across a week, rather than naming one required routine."), ("Resistance options", "Body weight, bands, free weights, machines and some everyday tasks can provide resistance."), ("Learning comes first", "A movement example is not automatically suitable for every person or setting.")]),
        cards("Five learning categories", "These labels organise questions. They do not prescribe a complete programme.", [("Squat", "Knee and hip bending patterns used in sitting, standing and some lifts."), ("Hinge", "Hip-dominant patterns used when reaching or lifting."), ("Push", "Moving resistance away from you."), ("Pull", "Moving resistance toward you."), ("Carry", "Holding and transporting an external object."), ("Brace and position", "Maintaining a useful trunk and joint position for the task.")]),
        cards("Major muscle groups", "General guidelines mention legs, hips, back, abdomen, chest, shoulders and arms.", [("Coverage", "Use the list to notice omissions, not to diagnose imbalances."), ("Exercise names vary", "Different exercises can involve several areas at once."), ("Ask for help", "A qualified instructor can explain which muscles a selected movement is intended to train.")]),
        cards("Home route", "Home can reduce travel and equipment barriers.", [("Start with space", "Check flooring, clearance, lighting and a stable support before choosing movements."), ("Use what you understand", "Body-weight options can provide resistance, but technique and suitability still matter."), ("Add equipment for a reason", "Buy bands or weights only when a chosen routine or instructor calls for them.")]),
        cards("Gym route", "A gym provides equipment and possible instruction, but the choices can be unfamiliar.", [("Induction", "Ask how to adjust, start and stop unfamiliar equipment."), ("Name your question", "Bring a movement category or machine name rather than asking for a complete transformation plan."), ("Record settings", "Write machine settings only after you have used and understood them.")]),
        cards("Equipment basics", "Equipment changes the task. It does not replace learning.", [("Stable first", "Check condition, adjustment, clear space and storage."), ("Labels are limits", "A product label does not establish personal suitability."), ("External load", "Record the labelled load and unit. Do not turn body weight into an invented training load.")]),
        cards("Warm-up and preparation", "Preparation should match the activity and setting.", [("Arrive ready", "Allow time to set up equipment and review the movement."), ("Start easier", "Use a familiar, easier version while checking position and control."), ("No universal script", "This Kit does not claim one warm-up prevents injury for everyone.")]),
        cards("Technique and instruction", "A written cue is not the same as individual coaching.", [("One cue at a time", "Record the instruction you were actually given."), ("Video has limits", "A demonstration shows an example and cannot assess your movement."), ("Uncertain means pause", "Ask for instruction before using equipment you cannot set up safely.")]),
        cards("Sets, repetitions and load", "These are record fields, not automatic targets.", [("Set", "A grouped bout of repetitions."), ("Repetition", "One completed movement cycle as defined for the exercise."), ("Load", "External resistance shown by the equipment or item."), ("Unknown", "Leave the field blank rather than guessing.")]),
        cards("Effort and recovery", "How an effort feels can change with sleep, familiarity and the task.", [("Record plainly", "Use a short note such as easy, manageable or stopped early."), ("Do not chase a score", "A higher effort is not automatically a better learning session."), ("Review patterns", "Use several records before drawing a conclusion.")]),
        cards("Gradual progression", "The HHS guidance supports increasing activity gradually.", [("Change one variable", "Consider frequency, repetitions, range, load or exercise complexity separately."), ("Keep a baseline", "A stable record helps you know what actually changed."), ("Instruction before complexity", "New equipment or advanced variations may need qualified guidance.")]),
        cards("Two available days", "A limited schedule can still support a clear starting structure.", [("Protect the appointments", "Choose two realistic times rather than an ideal seven-day plan."), ("Use learning goals", "Give each session one or two categories to practise."), ("Review attendance and clarity", "Record what happened before increasing the plan.")]),
        cards("When a week does not fit", "Adjust the structure without turning a missed session into failure.", [("Name the barrier", "Time, travel, access, instruction and recovery require different responses."), ("Use a smaller backup", "Choose preparation, a short familiar session or rescheduling."), ("Do not fabricate completion", "Planning and reading stay separate from completed activity.")]),
        table("Starting decision matrix", ["Situation", "Useful first action", "What to avoid"], [("No equipment", "Choose a movement to learn and check your space.", "Buying a large equipment set first."), ("Gym access", "Book an induction and list two questions.", "Using an unfamiliar machine without setup help."), ("Returning", "Choose a smaller known session and record it.", "Assuming your previous plan still fits."), ("Unsure", "Read one linked answer and seek instruction.", "Guessing at suitability or technique.")], widths=[0.22, 0.39, 0.39], row_height=62),
        sources_page(),
    ]},
    {"id": "strength-workbook", "role": "workbook", "title": "Starter Workbook", "filename": "beginner-strength-kit-workbook-v1.pdf", "purpose": "Help the reader choose a learning environment, questions and a first reviewable structure.", "pages": [
        cover("Starter Workbook", "Turn general strength knowledge into your own questions and next steps.", "10 GUIDED WORKING PAGES"),
        worksheet("Worked example", [("Setting", 2), ("Movement to learn", 2), ("Main appointment", 2), ("Backup", 2)], example="Example: Home. Learn the squat category using a chair-supported example from a qualified source. Main: Saturday 10:00. Backup: review the setup notes and reschedule within the week."),
        worksheet("What I already do", [("Activities I already recognise", 3), ("Movements or equipment I have used", 3), ("What I can describe confidently", 2)]),
        worksheet("Choose a setting", [("Home, gym or compare both", 2), ("Why this setting fits now", 3), ("One drawback I need to solve", 3)]),
        worksheet("Available equipment", [("Equipment already available", 3), ("What I know how to adjust", 2), ("What needs instruction", 3)]),
        worksheet("Movement to learn", [("One category or named movement", 2), ("Where I found the instruction", 2), ("One question I still have", 3)]),
        worksheet("Confidence barrier", [("What feels unfamiliar", 3), ("What would make the first visit easier", 3), ("Person or resource I can ask", 2)]),
        worksheet("Main and backup", [("Main learning appointment", 3), ("Smaller backup action", 3), ("What does not count as completion", 2)]),
        worksheet("Review question", [("What will I check after the session", 3), ("Record I need to keep", 3), ("One variable I may change later", 2)]),
        worksheet("My starting structure", [("Setting and movement", 2), ("Main and backup", 3), ("Instruction needed", 2), ("Review date", 2)]),
    ]},
    {"id": "strength-starter-sheets", "role": "starter_sheets", "title": "Home, Gym and Equipment Starter Sheets", "filename": "beginner-strength-kit-starter-sheets-v1.pdf", "purpose": "Prepare the environment and questions for a first strength-learning session.", "pages": [
        table("Home setup check", ["Check", "Ready?", "Action"], [("Clear floor and overhead space", "", ""), ("Stable surface or support", "", ""), ("Lighting and distractions", "", ""), ("Movement instruction selected", "", ""), ("Backup if setup is unavailable", "", "")], widths=[0.48, 0.16, 0.36], row_height=70),
        worksheet("Home starter sheet", [("Movement I am learning", 2), ("Instruction source", 2), ("Space or equipment needed", 3), ("Question after trying it", 3)]),
        worksheet("Gym starter sheet", [("Induction or support contact", 2), ("Two machines or areas to ask about", 3), ("Adjustment I need demonstrated", 3), ("What I will record", 2)]),
        table("Equipment decision", ["Question", "Your answer", "Next action"], [("What task requires it?", "", ""), ("Can I set it up correctly?", "", ""), ("Where will it be stored?", "", ""), ("Is a simpler option available?", "", ""), ("Who can answer suitability questions?", "", "")], widths=[0.38, 0.30, 0.32], row_height=70),
    ]},
    {"id": "strength-learning-log", "role": "learning_log", "title": "Movement Learning Log", "filename": "beginner-strength-kit-movement-learning-log-v1.pdf", "purpose": "Record what was practised, which instruction was used and what remains unclear.", "pages": [cover("Movement Learning Log", "Keep technique questions and completed practice separate from plans."), *weekly_pages("Learning record", 6, [("Date, setting and movement", 2), ("Instruction or cue used", 2), ("Sets, repetitions and external load if known", 2), ("What remains unclear", 2)]), worksheet("Learning review", [("Movement I now understand better", 3), ("Question that still needs instruction", 3), ("One next learning appointment", 2)])]},
    {"id": "strength-planner", "role": "planner", "title": "Weekly Strength Planner and Review", "filename": "beginner-strength-kit-weekly-planner-v1.pdf", "purpose": "Schedule learning appointments and compare plans with completed activity.", "pages": [cover("Weekly Strength Planner", "Plan, record and review without treating the plan as completion."), table("Worked week", ["Day", "Plan", "Backup", "Actual record"], [("Tue", "Gym induction: learn machine setup", "Write questions and rebook", "Induction attended; two settings recorded"), ("Sat", "Home: practise known squat example", "Check space and review notes", "20 minutes completed")], widths=[0.12, 0.31, 0.29, 0.28], row_height=80), *weekly_pages("Week", 4, [("Main appointments", 3), ("Smaller backup", 2), ("What actually happened", 3), ("One decision for next week", 2)]), worksheet("Four-week review", [("Appointments completed", 2), ("Movement questions answered", 3), ("Barrier that repeated", 3), ("One change for the next four weeks", 2)])]},
    {"id": "strength-knowledge-map", "role": "knowledge_map", "title": "Strength Knowledge Map", "filename": "beginner-strength-kit-knowledge-map-v1.pdf", "purpose": "Connect common beginner strength questions to checked FitRooted Knowledge.", "pages": [
        cover("Strength Knowledge Map", "Choose one question at a time and return to your Workbook with a decision."),
        cards("Starting questions", "Open fitrooted.com/knowledge and search the exact question.", [("What counts as strength training?", "Separate general guidance from a programme."), ("Which muscle groups matter?", "Understand the scope named in public guidance."), ("Do I need a gym?", "Compare settings before buying equipment."), ("Can body weight count?", "Understand resistance options and limitations."), ("How do I begin gradually?", "Use records before increasing complexity."), ("What if I only have two days?", "Build around real availability.")]),
        cards("Technique and equipment", "Use these questions to prepare for instruction.", [("How do I learn an unfamiliar machine?", "Ask for an induction and record settings."), ("What should I write in a learning log?", "Capture instruction, not invented assessment."), ("When should I seek individual help?", "Know when general education is insufficient."), ("How should I record load?", "Use the labelled external load and unit."), ("What is a repetition?", "Define the record field for the selected movement."), ("What is a set?", "Keep grouped repetitions clear.")]),
        cards("Planning and review", "These questions connect learning to a repeatable week.", [("How do I make a backup plan?", "Choose a smaller action for a named barrier."), ("What counts as completion?", "Keep plans, reading and activity separate."), ("When should I change the plan?", "Review records and change one variable."), ("How do strength and cardio fit together?", "Understand that they serve different guidance categories."), ("What after a missed week?", "Restart from current capacity and constraints."), ("What should progress mean?", "Include skill, confidence and consistency as well as load.")]),
        worksheet("Build a three-question path", [("Question to understand first", 2), ("Question needed for action", 2), ("Question to review later", 2), ("Decision I will record", 3)]),
    ]},
    {"id": "strength-progress-review", "role": "review", "title": "Progress Review", "filename": "beginner-strength-kit-progress-review-v1.pdf", "purpose": "Review four and twelve weeks without treating load as the only form of progress.", "pages": [cover("Strength Progress Review", "Review skill, consistency, confidence and records before changing the plan."), worksheet("Four-week review", [("What became more familiar", 3), ("Appointments completed", 2), ("Technique question still open", 3), ("One change for weeks 5-8", 2)]), worksheet("Eight-week review", [("Movement categories practised", 3), ("Barrier that changed", 3), ("Instruction or equipment still needed", 2), ("One change for weeks 9-12", 2)]), worksheet("Twelve-week review", [("What I can now explain", 3), ("What I can now set up", 3), ("Record that shows progress", 2), ("Next learning question", 2)])]},
]

strength["files"].append({"id": "strength-applied-guide", "role": "applied_guide", "title": "Applied Beginner Strength Guide", "filename": "beginner-strength-kit-applied-guide-v1.pdf", "purpose": "Turn the core concepts into three concrete learning routes, worked examples and review decisions.", "pages": [
    cover("Applied Beginner Strength Guide", "Three practical routes from first questions to a reviewable four-week structure.", "WORKED EXAMPLES + DECISION TOOLS"),
    cards("What this Guide helps you do", "Use examples to make decisions without treating them as an individual prescription.", [("Choose a route", "Compare home, gym and returning routes by access, instruction and setup."), ("Learn movement families", "Use squat, hinge, push, pull and carry to organise questions and coverage."), ("Build two appointments", "See how two learning sessions can divide movement families without fixing personal loads."), ("Review before progressing", "Use technique clarity, repeatability and recovery records before changing one variable.")]),
    table("Movement family field guide", ["Family", "Everyday idea", "Learning example", "Question to answer"], [("Squat", "Sit and stand", "Chair-supported squat pattern", "Can I control the range I chose?"), ("Hinge", "Reach toward an object", "Dowel or unloaded hinge lesson", "Am I moving from the hips as instructed?"), ("Push", "Move resistance away", "Wall or machine push lesson", "Is the setup stable and understood?"), ("Pull", "Move resistance toward you", "Band or machine row lesson", "Can I adjust the equipment correctly?"), ("Carry", "Hold and transport", "Light carry with clear space", "Can I keep the route and grip controlled?")], widths=[0.14, 0.23, 0.29, 0.34], row_height=68),
    table("Home route · two learning appointments", ["Appointment", "Learning focus", "Preparation", "Record after"], [("A", "Squat + push examples already understood", "Clear space; stable support; selected instruction", "Variation used, repetitions if known, open question"), ("B", "Hinge + pull or carry example", "Check band, item or support; remove trip hazards", "Setup, external load if labelled, what needs instruction")], widths=[0.13, 0.31, 0.28, 0.28], row_height=105),
    table("Gym route · two learning appointments", ["Appointment", "Learning focus", "Ask staff", "Record after"], [("A", "Induction plus one lower-body machine", "How to adjust, start, stop and select the lowest suitable setting", "Machine name, settings demonstrated, question remaining"), ("B", "One push and one pull machine", "How the seat and range are adjusted; where to stop if uncertain", "Settings used, labelled load, whether instruction is still needed")], widths=[0.13, 0.29, 0.31, 0.27], row_height=105),
    cards("Returning route", "Use current evidence rather than recreating an old plan.", [("Keep", "Choose one or two familiar movements and the setting that is still available."), ("Reduce decisions", "Use fewer movements or a shorter familiar appointment while you rebuild the record."), ("Recheck setup", "Treat changed equipment, access or confidence as a new instruction need."), ("Review early", "After one or two attempts, decide what stays before adding load or complexity.")]),
    table("Technique observation checklist", ["Check", "What you can record", "When to pause"], [("Setup", "Surface, support, equipment setting and clear space", "You cannot make the setup stable or understood"), ("Instruction", "Source, cue and version of the movement", "The equipment or movement is unfamiliar"), ("Control", "Range and pace you could repeat consistently", "You lose control or cannot follow the cue"), ("Response", "What felt manageable and what changed", "Pain, concerning symptoms or a personal restriction needs advice")], widths=[0.18, 0.47, 0.35], row_height=82),
    cards("Progression decision ladder", "Change one variable only after the current version is understood and repeatable.", [("1 · Repeat", "Keep the same setup long enough to produce a useful record."), ("2 · Review", "Check instruction clarity, control, repeatability and recovery."), ("3 · Choose one variable", "Consider frequency, repetitions, range, external load or complexity separately."), ("4 · Record the change", "Name exactly what changed so the next review can compare like with like.")], numbered=True),
    table("Equipment decision matrix", ["Situation", "Useful choice", "Avoid"], [("No equipment", "Learn a supported body-weight example and check space", "Buying a full set before choosing a task"), ("One band", "Use only an anchor and movement you understand", "Improvised anchors or damaged equipment"), ("Adjustable weights", "Record the labelled external load and unit", "Treating body weight as an invented load"), ("Gym machines", "Ask for adjustment and stop instructions", "Copying another person's settings")], widths=[0.22, 0.45, 0.33], row_height=78),
    cards("Three beginner situations", "Notice how the next decision changes with the barrier.", [("Home, no equipment", "Choose one supported movement lesson, prepare the space and record the question that remains."), ("Gym, low confidence", "Book an induction, bring two machine questions and finish after the planned learning scope."), ("Returning after a break", "Choose familiar movements at a smaller current level, then review after the first two attempts.")]),
    table("Four-week learning map", ["Week", "Main purpose", "Evidence to keep", "Decision"], [("1", "Choose setting and learn setup", "Instruction source and open questions", "What needs clarification?"), ("2", "Repeat the same movement families", "Completed records and setup notes", "What became familiar?"), ("3", "Protect two realistic appointments", "Plan versus actual record", "What barrier repeated?"), ("4", "Review before changing", "Technique, consistency and recovery notes", "Keep or change one variable")], widths=[0.10, 0.31, 0.32, 0.27], row_height=78),
    cards("Open the checked answer", "Select the question that matches the decision in front of you.", [("How do I start strength training?", "Use before choosing a first learning route.", "https://fitrooted.com/answers/getting-started"), ("What equipment do I need at home?", "Use before buying or improvising equipment.", "https://fitrooted.com/answers/home-equipment"), ("Can two workout days be useful?", "Use when organising two repeatable appointments.", "https://fitrooted.com/answers/two-days-a-week"), ("When should I progress?", "Use before making a beginner routine more demanding.", "https://fitrooted.com/answers/progress-gradually")]),
    sources_page(),
]})


consistency = {
    "id": "consistency-restart-kit", "title": "Consistency & Restart Kit", "price": 900,
    "bestFor": "Adults who know what they want to do but need a practical way to handle interruptions and restart.",
    "summary": "A barrier, cue, backup-plan and restart system that helps turn interruptions into reviewable decisions.",
    "sections": [
        {"id": "barriers", "title": "Name the barrier", "purpose": "Separate time, access, confidence and recovery barriers before choosing a response.", "knowledge": ["exercise-consistency"], "sourceIds": ["hhs-guidelines"]},
        {"id": "main-and-backup", "title": "Main and backup", "purpose": "Define a smaller useful option without calling it punishment or failure.", "knowledge": ["two-days-a-week"], "sourceIds": ["hhs-guidelines"]},
        {"id": "restart", "title": "Restart after a break", "purpose": "Review what changed and choose a current starting point.", "knowledge": ["restart-after-break"], "sourceIds": ["hhs-guidelines"]},
        {"id": "review", "title": "Review and adjust", "purpose": "Use real records to keep, simplify or reschedule one part of the plan.", "knowledge": ["exercise-consistency"], "sourceIds": ["cdc-activity"]},
    ],
}

consistency["files"] = [
    {"id": "consistency-start-here", "role": "start_here", "title": "Start Here", "filename": "consistency-restart-kit-start-here-v1.pdf", "purpose": "Choose the shortest useful route through the Consistency & Restart Kit.", "pages": [cover("Consistency & Restart Kit", "Name the barrier, build a backup and restart from where you are now."), cards("Choose the page you need", "Open the tool for the current problem.", [("Barrier and cue workbook", "Name what stopped the action and choose a cue you can observe."), ("Main and backup planner", "Keep a full option and a smaller useful alternative."), ("Restart workbook", "Review what changed before rebuilding the week."), ("Reflection and tracker", "Use real records to decide what to keep or adjust."), ("Knowledge Map", "Read one checked answer connected to the barrier.")]), cards("First 20 minutes", "Finish with one dated action.", [("Name", "Write the specific action that did not happen."), ("Separate", "Choose the barrier category that best fits the record."), ("Shrink", "Write one smaller backup that still has a purpose."), ("Schedule", "Give the next attempt a date and cue.")], numbered=True), worksheet("Your restart decision", [("Action I want to restart", 2), ("What changed", 3), ("Smaller first step", 2), ("Review date", 2)])]},
    {"id": "consistency-core-guide", "role": "guide", "title": "Core Guide", "filename": "consistency-restart-kit-core-guide-v1.pdf", "purpose": "Explain barriers, cues, backup plans and restarts without turning consistency into a character judgement.", "pages": [
        cover("Consistency and restart", "Organise the next attempt using barriers, cues, backups and honest records.", "16-PAGE CORE GUIDE"),
        cards("How to use this Guide", "Start with the section that matches the interruption.", [("A plan keeps slipping", "Name the repeated barrier."), ("The day becomes busy", "Use a defined backup."), ("A break has lasted", "Review what changed and restart smaller."), ("The plan no longer fits", "Change one part after reviewing records.")]),
        cards("Consistency is a record, not an identity", "Use observable information instead of labels such as lazy or disciplined.", [("Record the event", "What was planned and what happened?"), ("Name the condition", "Time, place, access and confidence can be changed differently."), ("Choose a response", "Keep, reschedule, simplify or seek support.")]),
        cards("Five barrier categories", "Choose the category that explains the event most directly.", [("Time", "The available window was shorter or disappeared."), ("Access", "Space, travel, equipment or opening hours blocked the plan."), ("Clarity", "The next action or setup was not understood."), ("Confidence", "The setting or task felt unfamiliar."), ("Recovery and capacity", "The current plan did not fit the person’s present capacity; individual concerns may need professional advice."), ("Competing priority", "Another defined responsibility took the time.")]),
        cards("Use a cue you can observe", "A cue identifies when the action becomes available.", [("Time cue", "A specific time may work for stable schedules."), ("Event cue", "After breakfast, after arriving home or after closing a laptop."), ("Place cue", "Equipment or shoes prepared in the intended location."), ("Review cue", "A weekly calendar appointment to compare plan and record.")]),
        cards("Main plan and backup", "A backup should preserve the purpose while reducing a named barrier.", [("Main", "The normal action when time, place and access are available."), ("Backup", "A smaller, specific action for the identified barrier."), ("Reschedule", "Move the main action when a smaller version would not serve the same purpose."), ("Pause", "Stop and seek help when the issue is pain, injury or another individual concern.")]),
        cards("A useful backup is specific", "Avoid vague promises to do something later.", [("Time barrier", "Use a shorter familiar option or move the appointment."), ("Travel barrier", "Choose a planned home or walking option."), ("Access barrier", "Prepare a no-equipment alternative you understand."), ("Clarity barrier", "Use the time to obtain instruction rather than guessing.")]),
        cards("Busy week", "A busy week needs a smaller structure, not a moral judgement.", [("Protect one anchor", "Choose the appointment most likely to survive."), ("Define minimum useful actions", "Name duration, place and purpose."), ("Keep completion honest", "Preparation and reading remain separate from activity."), ("Return to normal deliberately", "Put the review date in the calendar.")]),
        cards("After a missed day", "One missed action is a record, not evidence that the entire plan failed.", [("Do not double automatically", "Extra activity is not required as punishment."), ("Check the barrier", "Use the event to improve the next attempt."), ("Use the next planned point", "Return at the next suitable cue or reschedule clearly.")]),
        cards("After a missed week", "Review the whole week before deciding what to change.", [("What changed?", "Availability, access, confidence or priorities may differ."), ("What remains usable?", "Keep parts that still fit."), ("What becomes smaller?", "Reduce one part for the first week back."), ("What needs help?", "Seek individual support where general tools are insufficient.")]),
        cards("Restart from current information", "Previous records are context, not a command to resume at the same level.", [("Choose a current starting point", "Use a familiar, manageable action."), ("Recheck equipment and setting", "Do not assume access or setup is unchanged."), ("Schedule review early", "Review after the first one or two attempts.")]),
        cards("Make the plan visible", "A plan should name an action, cue, place and backup.", [("Action", "What exactly will happen?"), ("Cue", "When does the opportunity begin?"), ("Place", "Where will it happen?"), ("Backup", "What changes for the named barrier?"), ("Record", "Where will completion be written?")]),
        cards("Review without overreacting", "Use several records where possible.", [("Keep", "Parts that repeatedly fit."), ("Simplify", "One variable that repeatedly blocks action."), ("Reschedule", "A better cue or time."), ("Ask", "A question that needs instruction or checked knowledge.")]),
        cards("What this Kit does not do", "Planning tools have clear limits.", [("No diagnosis", "Barrier prompts do not assess a health condition."), ("No guaranteed habit", "A cue or tracker does not guarantee adherence."), ("No punishment", "Missed records do not trigger compensatory exercise."), ("No fabricated completion", "Only the user records what happened.")]),
        table("Restart decision matrix", ["Current situation", "Use this tool", "Next decision"], [("One missed action", "Barrier note", "Keep, reschedule or use backup"), ("Busy week ahead", "Busy Week Template", "Protect one anchor and define backups"), ("Longer break", "Restart Workbook", "Choose a current smaller start"), ("Repeated same barrier", "Four-Week Review", "Change one variable")], widths=[0.28, 0.31, 0.41], row_height=66),
        sources_page(),
    ]},
    {"id": "consistency-barrier-workbook", "role": "workbook", "title": "Barrier and Cue Workbook", "filename": "consistency-restart-kit-barrier-cue-workbook-v1.pdf", "purpose": "Turn interruptions into specific barrier and cue decisions.", "pages": [cover("Barrier and Cue Workbook", "Describe what happened, choose the best-fit category and set one observable cue."), worksheet("Worked example", [("Plan", 2), ("What happened", 2), ("Barrier", 2), ("Cue and next action", 2)], example="Example: Planned a gym visit after work. A late meeting removed the travel window. Barrier: time. Cue: when I close the laptop on Thursday, check whether the 30-minute window remains; use the scheduled home backup if it does not."), worksheet("Describe the event", [("What was planned", 2), ("What actually happened", 3), ("What was outside my control", 2), ("What I can change", 2)]), worksheet("Choose the barrier", [("Time, access, clarity, confidence, capacity or competing priority", 2), ("Evidence from the event", 3), ("A category I ruled out", 2)]), worksheet("Choose a cue", [("Time, event or place cue", 2), ("Exact observable moment", 2), ("What will be ready then", 3)]), worksheet("Test the cue", [("Date of first test", 2), ("What happened", 3), ("Keep or change the cue", 2), ("Reason", 2)])]},
    {"id": "consistency-plan-pack", "role": "planner", "title": "Main Plan, Backup and Busy Week Pack", "filename": "consistency-restart-kit-plan-pack-v1.pdf", "purpose": "Define a normal plan, a smaller backup and a deliberate busy-week structure.", "pages": [cover("Main Plan and Backup", "Keep the purpose visible while changing one named constraint."), worksheet("Main and backup", [("Main action, day and place", 3), ("Barrier the backup addresses", 2), ("Smaller backup action", 3), ("What does not count as completion", 2)]), table("Backup decision table", ["Barrier", "Possible response", "Your chosen response"], [("Time", "Shorter familiar option or clear reschedule", ""), ("Access", "Prepared home or walking option", ""), ("Clarity", "Instruction appointment or checked reading", ""), ("Confidence", "Familiar setting or support person", "")], widths=[0.22, 0.45, 0.33], row_height=76), worksheet("Busy week", [("One anchor to protect", 2), ("Two smaller options", 3), ("What I am deliberately pausing", 2), ("Date normal planning resumes", 2)]), worksheet("End-of-week review", [("What happened", 3), ("Which backup was useful", 2), ("What still did not fit", 3), ("One decision for next week", 2)]), worksheet("Reusable plan", [("Main", 3), ("Backup", 3), ("Cue", 2), ("Review date", 2)])]},
    {"id": "consistency-restart-workbook", "role": "restart_workbook", "title": "Restart Workbook", "filename": "consistency-restart-kit-restart-workbook-v1.pdf", "purpose": "Review what changed during a break and choose a current, reviewable restart.", "pages": [cover("Restart Workbook", "Use current information instead of assuming the previous plan still fits."), worksheet("What changed", [("When the previous routine stopped", 2), ("Changes in time, place or access", 3), ("Changes in confidence or clarity", 3)]), worksheet("What remains usable", [("Activity or setting still familiar", 3), ("Equipment and access still available", 3), ("Previous record that remains useful", 2)]), worksheet("Choose a smaller start", [("First action", 2), ("Why this fits now", 3), ("What I am not adding yet", 2), ("Review after", 2)]), worksheet("Prepare the setting", [("Place and equipment check", 3), ("Instruction needed", 2), ("Backup if access changes", 3)]), worksheet("First attempt record", [("Date and action", 2), ("What actually happened", 3), ("What felt familiar", 2), ("What needs adjustment", 3)]), worksheet("Second attempt record", [("Date and action", 2), ("What actually happened", 3), ("Barrier or change", 2), ("Keep or adjust", 3)]), worksheet("Restart decision", [("What stays", 3), ("What becomes smaller", 2), ("What needs instruction", 2), ("Next review date", 2)])]},
    {"id": "consistency-reflection-tracker", "role": "tracker", "title": "Weekly Reflection and Consistency Tracker", "filename": "consistency-restart-kit-reflection-tracker-v1.pdf", "purpose": "Track planned and actual actions, barriers and one weekly adjustment.", "pages": [cover("Consistency Tracker", "Twelve weeks of plans, actual records and one decision at a time."), table("Worked week", ["Planned", "Actual", "Barrier", "Decision"], [("Tue gym", "Late meeting; no session", "Time", "Thu home backup"), ("Thu home", "20 minutes completed", "None", "Keep cue"), ("Sat walk", "35 minutes completed", "None", "Keep")], widths=[0.22, 0.29, 0.18, 0.31], row_height=72), *weekly_pages("Week", 12, [("Main plan and backup", 2), ("What actually happened", 3), ("Barrier observed", 2), ("One decision for next week", 2)]), worksheet("Twelve-week reflection", [("Plan elements that repeatedly fit", 3), ("Barrier that repeated", 3), ("Useful backup", 2), ("One next question", 2)])]},
    {"id": "consistency-knowledge-map", "role": "knowledge_map", "title": "Consistency Knowledge Map", "filename": "consistency-restart-kit-knowledge-map-v1.pdf", "purpose": "Connect common consistency and restart questions to checked FitRooted Knowledge.", "pages": [cover("Consistency Knowledge Map", "Read one answer, make one decision, then return to your records."), cards("Barriers", "Search these questions in FitRooted Knowledge.", [("Why does the same plan keep slipping?", "Separate time, access, clarity and confidence."), ("How small can a backup be?", "Keep purpose and define completion."), ("What if my schedule changes weekly?", "Use event cues and short review cycles."), ("Do I need to make up a missed workout?", "Avoid punishment and return deliberately."), ("How do I plan a busy week?", "Protect one anchor and name what pauses."), ("When is a plan too complicated?", "Count decisions and setup steps.")]), cards("Restart", "Use current information after a break.", [("Where should I restart?", "Choose a familiar manageable action."), ("Can I resume my old plan?", "Review changes before assuming it fits."), ("What should I record?", "Keep plans and actual activity separate."), ("How soon should I review?", "Review after the first one or two attempts."), ("What if confidence is the barrier?", "Use familiar settings or qualified support."), ("When do I need professional advice?", "General planning tools do not assess symptoms or restrictions.")]), cards("Review", "Make one change at a time.", [("What worked?", "Identify the cue, place and action that fit."), ("What did not fit?", "Use the event record rather than a self-judgement."), ("What should stay?", "Keep repeated workable parts."), ("What should change?", "Choose one barrier-linked variable."), ("What question comes next?", "Link the record to checked Knowledge."), ("How do I know I restarted?", "Use explicit completed records, not page views.")]), worksheet("Build a three-question path", [("Question to understand", 2), ("Question for the next action", 2), ("Question for review", 2), ("Decision I will record", 3)])]},
    {"id": "consistency-review-cards", "role": "reference_cards", "title": "Restart and Review Cards", "filename": "consistency-restart-kit-review-cards-v1.pdf", "purpose": "Provide compact prompts for missed actions, busy weeks, longer breaks and weekly review.", "landscape": True, "pages": [cards("Missed action and busy week", "Use one card for the current event.", [("Missed action", "Record what happened. Name the barrier. Return at the next cue or reschedule. Do not add punishment."), ("Busy week", "Protect one anchor. Define two smaller options. Name what pauses. Set a return date.")]), cards("Restart and repeated barrier", "Use records before adding complexity.", [("Longer break", "Review what changed. Choose a familiar smaller start. Check access and instruction. Review early."), ("Repeated barrier", "Find the repeated category. Change one variable. Keep the parts that still fit.")]), cards("Weekly review", "Finish with one written decision.", [("Keep", "Which action, cue and place repeatedly fit?"), ("Adjust", "Which single variable will change next week?"), ("Ask", "Which question needs checked knowledge or instruction?"), ("Record", "Where will actual completion be written?")])]},
    {"id": "consistency-decision-log", "role": "decision_log", "title": "Four-Week Decision Log", "filename": "consistency-restart-kit-decision-log-v1.pdf", "purpose": "Track one planning change across four weeks without changing several variables at once.", "pages": [cover("Four-Week Decision Log", "Change one variable, observe the next week and keep the record honest."), *weekly_pages("Decision week", 4, [("Variable I changed", 2), ("Why I changed it", 2), ("What happened", 3), ("Keep, reverse or adjust", 2)]), worksheet("Four-week decision", [("Change that helped", 3), ("Change that did not solve the barrier", 3), ("What remains unknown", 2), ("Next decision", 2)])]},
]

consistency["files"].append({"id": "consistency-scenario-playbook", "role": "playbook", "title": "Restart Scenario Playbook", "filename": "consistency-restart-kit-scenario-playbook-v1.pdf", "purpose": "Show how different barriers lead to different backup and restart decisions through worked situations.", "pages": [
    cover("Restart Scenario Playbook", "Worked situations, a seven-day restart route and decisions for ordinary interruptions.", "REAL-LIFE CASES + DECISION FLOW"),
    table("Choose the tool for today's situation", ["Situation", "Start here", "Decision to finish with"], [("One missed action", "Barrier note", "Keep, reschedule or use backup"), ("Busy week ahead", "Busy Week page", "One anchor, two smaller options, return date"), ("Access changed", "Main and Backup page", "Alternative place or deliberate reschedule"), ("Longer break", "Restart Workbook", "Familiar smaller first attempt"), ("Same barrier repeated", "Four-Week Decision Log", "Change one barrier-linked variable")], widths=[0.27, 0.28, 0.45], row_height=70),
    cards("A simple decision flow", "Use the event record rather than judging motivation.", [("1 · What happened?", "Write the planned action and the actual event."), ("2 · Which barrier fits?", "Choose time, access, clarity, confidence, capacity or competing priority."), ("3 · Is there a useful backup?", "Use a smaller familiar option only when it addresses the barrier."), ("4 · What happens next?", "Keep, reschedule, simplify or seek instruction; write one decision.")], numbered=True),
    table("Case · a late meeting", ["Event", "Evidence", "Decision"], [("Plan", "Gym after work on Tuesday", "Keep the purpose: one strength appointment"), ("What happened", "Meeting ended after the travel window", "Barrier is time, not access or confidence"), ("Backup", "Prepared familiar home option on Thursday", "Use only if Thursday window remains"), ("Review", "Thursday option completed and recorded", "Keep the backup for similar weeks")], widths=[0.20, 0.42, 0.38], row_height=78),
    table("Case · gym access changed", ["Event", "Evidence", "Decision"], [("Plan", "Saturday machine session", "Do not count the plan as completion"), ("What happened", "Gym closed unexpectedly", "Barrier is access"), ("Backup", "Familiar walk or deliberate reschedule", "Do not substitute unfamiliar home equipment"), ("Review", "Walk completed; gym rebooked", "Keep access backup separate from strength learning")], widths=[0.20, 0.42, 0.38], row_height=78),
    table("Case · confidence is the barrier", ["Event", "Evidence", "Decision"], [("Plan", "First visit to an unfamiliar gym", "Preparation alone is not a completed session"), ("What happened", "Equipment layout and setup were unclear", "Barrier is confidence plus clarity"), ("Response", "Book induction and write two questions", "Use familiar activity meanwhile"), ("Review", "Induction completed; one machine understood", "Keep the smaller learning route")], widths=[0.20, 0.42, 0.38], row_height=78),
    table("Case · returning after six weeks", ["Event", "Evidence", "Decision"], [("Previous routine", "Three weekly sessions before travel", "Old volume is historical context"), ("Current position", "Access restored; schedule different", "Choose current times first"), ("First attempt", "One familiar shorter session", "Record response and questions"), ("Review", "Two attempts fit; one movement needs instruction", "Keep schedule; seek instruction before complexity")], widths=[0.20, 0.42, 0.38], row_height=78),
    table("Seven-day restart route", ["Day", "Action", "Output"], [("1", "Describe what changed and choose one familiar activity", "One current starting point"), ("2", "Check place, access and instruction needs", "A prepared setting"), ("3", "Schedule the first smaller attempt and backup", "A dated plan"), ("4-5", "Complete or record why it changed", "An honest actual record"), ("6", "Review the first attempt", "One keep/change decision"), ("7", "Schedule the second attempt", "A repeatable next step")], widths=[0.13, 0.49, 0.38], row_height=64),
    worksheet("Build an if-then backup", [("If this specific barrier happens", 3), ("Then I will use this familiar option or reschedule rule", 3), ("This does not count as completion until", 2), ("I will review it on", 2)], example="Example: If the work meeting removes the travel window, then I will use Thursday's prepared home option. It counts only when the activity is actually completed and recorded."),
    cards("Open the checked answer", "Use a complete answer when the situation needs more than a card.", [("Restart after a break", "Use your current starting point.", "https://fitrooted.com/answers/restart-after-break"), ("Plan a busy week", "Protect an anchor and define what pauses.", "https://fitrooted.com/answers/busy-week"), ("Make exercise easier to keep doing", "Test cues and manageable starting actions.", "https://fitrooted.com/answers/staying-consistent"), ("Do short sessions count?", "Understand what a smaller activity record means.", "https://fitrooted.com/answers/short-workouts")]),
    sources_page(),
]})


planning = {
    "id": "planning-progress-kit", "title": "12-Week Planning & Progress Kit", "price": 700,
    "bestFor": "Adults who already know the activities they want to do and need a clear planning and record system.",
    "summary": "A printable and editable twelve-week system for plans, activity records and practical reviews.",
    "sections": [
        {"id": "plan", "title": "Plan", "purpose": "Place intended actions into a real week and define a backup.", "knowledge": ["two-days-a-week"], "sourceIds": ["hhs-guidelines"]},
        {"id": "record", "title": "Record", "purpose": "Save actual activity separately from plans and page views.", "knowledge": ["exercise-consistency"], "sourceIds": ["cdc-activity"]},
        {"id": "review", "title": "Review", "purpose": "Compare plans with records and change one variable for the next period.", "knowledge": ["restart-after-break"], "sourceIds": ["hhs-guidelines"]},
    ],
}

planning["files"] = [
    {"id": "planning-start-here", "role": "start_here", "title": "Start Here", "filename": "planning-progress-kit-start-here-v1.pdf", "purpose": "Set up the twelve-week planning and recording system.", "pages": [cover("12-Week Planning & Progress Kit", "Plan what you intend, record what happened and review one change at a time."), cards("Choose your format", "Use print, spreadsheet or both without duplicating records.", [("Printable", "Use weekly pages when handwriting supports the review."), ("Spreadsheet", "Use filters and totals when you want one editable record."), ("Hybrid", "Plan on paper and transfer only completed records to the spreadsheet."), ("One source of truth", "Choose where final actual records live.")]), cards("First 20 minutes", "Set up before adding twelve weeks of detail.", [("Name the period", "Choose week-one start and your local date format."), ("Add known appointments", "Write intended actions you already understand."), ("Define one backup", "Choose a smaller or rescheduled option."), ("Set review dates", "Reserve week 4, 8 and 12 checkpoints.")], numbered=True), worksheet("System setup", [("Week-one start date", 2), ("Where final records will live", 2), ("One weekly review appointment", 2), ("One backup rule", 3)])]},
    {"id": "planning-overview", "role": "overview", "title": "12-Week Overview", "filename": "planning-progress-kit-overview-v1.pdf", "purpose": "Map the twelve-week period, review dates and known constraints.", "pages": [cover("12-Week Overview", "See the whole period before filling every week."), table("Twelve-week map", ["Weeks", "Main focus", "Known constraint", "Checkpoint"], [("1-4", "", "", "Week 4"), ("5-8", "", "", "Week 8"), ("9-12", "", "", "Week 12")], widths=[0.16, 0.30, 0.32, 0.22], row_height=120), worksheet("Known dates and constraints", [("Travel, work or family dates", 4), ("Access or equipment changes", 3), ("Weeks needing a smaller structure", 3)]), worksheet("Review questions", [("What do I want to know at week 4", 2), ("What do I want to know at week 8", 2), ("What do I want to know at week 12", 2), ("Record needed to answer these questions", 3)])]},
    {"id": "planning-weekly-planner", "role": "planner", "title": "Weekly Planner", "filename": "planning-progress-kit-weekly-planner-v1.pdf", "purpose": "Plan twelve weeks and compare each plan with actual records.", "pages": [cover("Weekly Planner", "Twelve distinct weeks with space for a main plan, backup and actual record."), table("Worked week", ["Day", "Intended action", "Backup", "Actual"], [("Mon", "Walk 30 min", "Walk 10 min after lunch", "Walked 20 min"), ("Wed", "Strength session", "Reschedule Thu", "Completed Thu"), ("Sat", "Cycle 45 min", "Familiar walk", "No record; travel")], widths=[0.12, 0.30, 0.29, 0.29], row_height=74), *weekly_pages("Week", 12, [("Intended actions", 3), ("Backup or reschedule rule", 2), ("Actual records", 3), ("One note for review", 2)])]},
    {"id": "planning-activity-log", "role": "activity_log", "title": "Activity and Strength Log", "filename": "planning-progress-kit-activity-strength-log-v1.pdf", "purpose": "Record dated activity and strength details without inventing missing values.", "pages": [cover("Activity and Strength Log", "Record dates, duration and explicit equipment values. Leave unknown fields blank."), table("Activity log", ["Date", "Activity", "Minutes", "Plan link", "Notes"], [("", "", "", "", "") for _ in range(8)], widths=[0.14, 0.24, 0.12, 0.20, 0.30], row_height=62), *[table(f"Strength log {i}", ["Date", "Movement", "Sets", "Reps", "External load", "Unit"], [("", "", "", "", "", "") for _ in range(8)], widths=[0.14, 0.25, 0.10, 0.10, 0.25, 0.16], row_height=62) for i in range(1, 6)], worksheet("Log review", [("Entries with missing information", 3), ("Pattern I can describe from records", 3), ("Question the records cannot answer", 2), ("Next recording decision", 2)])]},
    {"id": "planning-cardio-log", "role": "cardio_log", "title": "Walking and Cardio Log", "filename": "planning-progress-kit-cardio-log-v1.pdf", "purpose": "Record walking and aerobic activity using explicit dates, duration and user-chosen labels.", "pages": [cover("Walking and Cardio Log", "Keep completed activity separate from intended activity."), *[table(f"Walking and cardio records {i}", ["Date", "Activity", "Minutes", "User label", "Note"], [("", "", "", "", "") for _ in range(8)], widths=[0.15, 0.25, 0.14, 0.18, 0.28], row_height=62) for i in range(1, 6)], worksheet("Cardio review", [("Activities recorded most often", 3), ("Planned entries without actual records", 3), ("Barrier or access pattern", 2), ("One planning change", 2)])]},
    {"id": "planning-review-book", "role": "review", "title": "Weekly and Monthly Review Book", "filename": "planning-progress-kit-review-book-v1.pdf", "purpose": "Review planned and actual activity at weekly and four-week checkpoints.", "pages": [cover("Review Book", "Use records to decide what stays, what changes and what remains unknown."), *weekly_pages("Weekly review", 6, [("What I planned", 2), ("What I recorded", 3), ("What got in the way", 2), ("One change for next week", 2)]), worksheet("Week 4 checkpoint", [("What repeatedly fit", 3), ("What repeatedly changed", 3), ("One decision for weeks 5-8", 2)]), worksheet("Week 8 checkpoint", [("What became easier to organise", 3), ("Record that remains incomplete", 2), ("One decision for weeks 9-12", 2)]), worksheet("Week 12 review", [("Difference between plan and actual records", 3), ("Useful pattern", 3), ("Question the data cannot answer", 2), ("Next twelve-week decision", 2)])]},
]

planning["files"].append({"id": "planning-review-guide", "role": "guide", "title": "Planning and Review Guide", "filename": "planning-progress-kit-review-guide-v1.pdf", "purpose": "Explain how to set up one source of truth, read the records and make useful week 4, 8 and 12 decisions.", "pages": [
    cover("Planning and Review Guide", "Turn twelve weeks of entries into clear decisions without inventing missing data.", "SETUP + INTERPRETATION + EXAMPLES"),
    cards("One system, three jobs", "Keep plans, records and reviews distinct.", [("Plan", "Write the intended action, date and backup before the week."), ("Record", "Enter only activity that happened, with explicit known values."), ("Review", "Compare plan and record, name the barrier and change one variable."), ("Question", "Save what the records cannot answer instead of guessing.")]),
    table("Choose one source of truth", ["Approach", "Use it when", "Rule"], [("Print only", "Handwriting supports your weekly review", "Keep final actual records on the printed pages"), ("Spreadsheet only", "You want totals, filters and editable records", "Enter plans and completed records in their separate tabs"), ("Hybrid", "You plan on paper but want digital totals", "Transfer only completed records to the spreadsheet")], widths=[0.20, 0.42, 0.38], row_height=92),
    table("Worked week · plan versus record", ["Planned", "Actual record", "What the data supports", "Decision"], [("Mon walk 30 min", "Mon walk 20 min", "Activity happened; duration differed", "Keep time; review route"), ("Wed strength", "Completed Thu; movements recorded", "Reschedule worked", "Keep Thursday backup"), ("Sat cycle 45 min", "No activity record; travel noted", "Plan was not completed", "Choose travel backup next time")], widths=[0.23, 0.27, 0.29, 0.21], row_height=86),
    cards("Read totals carefully", "A dashboard organises records; it does not explain every outcome.", [("Planned entries", "Shows how much was scheduled, not how much was completed."), ("Completed entries", "Counts explicit completed records; missing data stays missing."), ("Recorded minutes", "Adds known duration only and does not estimate blanks."), ("Completion rate", "Compares completed entries with plans when both were recorded consistently."), ("Strength records", "Counts named movement records; it does not judge technique or suitability."), ("Open questions", "Shows decisions that still need checked knowledge or instruction.")]),
    table("Checkpoint questions", ["Checkpoint", "Look for", "Decision"], [("Week 4", "Which times, places and backups repeatedly fit?", "Keep the workable structure for weeks 5-8"), ("Week 8", "Which barrier or missing field repeats?", "Change one planning or recording variable"), ("Week 12", "What can the records support and what remains unknown?", "Choose the next period and one question")], widths=[0.18, 0.48, 0.34], row_height=94),
    cards("When the record is incomplete", "Unknown is different from zero.", [("Missing duration", "Keep the activity record but leave minutes blank."), ("Unclear status", "Do not count a plan as completed without an actual record."), ("Changed entry", "Correct the original record and keep the reason in notes."), ("Duplicate entry", "Keep one final source of truth before reviewing totals.")]),
    cards("Open the checked answer", "Use checked knowledge when the records raise a question.", [("Can two workout days be useful?", "Organise limited weekly availability.", "https://fitrooted.com/answers/two-days-a-week"), ("Restart after a break", "Set the next period from the current position.", "https://fitrooted.com/answers/restart-after-break"), ("Plan a busy week", "Choose an anchor, backups and a return date.", "https://fitrooted.com/answers/busy-week"), ("When should I progress?", "Review before increasing complexity.", "https://fitrooted.com/answers/progress-gradually")]),
    sources_page(),
]})


PRODUCTS = [strength, consistency, planning]


def write_content(product: dict):
    lines = [
        "---", f"product_id: {product['id']}", "version: 1.0", "content_status: refined_production_files_complete",
        "quality_status: user_centered_rendered_and_link_checked", "sales_status: hidden_until_multi_product_checkout", "---", "",
        f"# {product['title']}", "", product["summary"], "", "## Best for", "", product["bestFor"], "", "## Files", "",
    ]
    for f in product["files"]:
        lines.append(f"- **{f['title']}** - {f['purpose']}")
    lines += ["", "## Sections", ""]
    for section in product["sections"]:
        lines.append(f"### {section['title']}\n\n{section['purpose']}\n")
    lines += ["## Content boundaries", "", "- General adult fitness education and organisation tools.", "- No diagnosis, treatment, individual exercise prescription or guaranteed outcome.", "- Planned activity, page views and saved notes are never treated as completed activity.", "- Source references support general concepts; FitRooted worksheets are original applications.", ""]
    CONTENT.mkdir(parents=True, exist_ok=True)
    (CONTENT / f"{product['id']}-v1.md").write_text("\n".join(lines), encoding="utf-8")


def render_for_qa(pdf_path: Path, out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    subprocess.run(["pdftoppm", "-png", "-r", "90", str(pdf_path), str(out_dir / pdf_path.stem)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def make_previews(product: dict):
    preview_dir = PREVIEWS / product["id"]
    preview_dir.mkdir(parents=True, exist_ok=True)
    choices = []
    for file in product["files"]:
        if file["format"] != "PDF":
            continue
        pdf = PRIVATE / product["id"] / "1.0" / file["filename"]
        prefix = QA / "preview-source" / product["id"] / file["id"]
        prefix.mkdir(parents=True, exist_ok=True)
        subprocess.run(["pdftoppm", "-f", "1", "-singlefile", "-jpeg", "-r", "135", str(pdf), str(prefix / "page")], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        source = prefix / "page.jpg"
        target = preview_dir / f"{file['role']}.jpg"
        target.write_bytes(source.read_bytes())
        choices.append({"fileId": file["id"], "image": f"/images/shop/{product['id']}/{target.name}", "title": file["title"]})
    return choices


def main():
    QA.mkdir(parents=True, exist_ok=True)
    report = []
    for product in PRODUCTS:
        file_specs = list(product["files"])
        built = []
        for file_spec in file_specs:
            built.append(make_pdf(product, file_spec))
        built.append(make_complete_edition(product, built))
        built.append(make_letter_print_pack(product, file_specs))
        product["files"] = built
        write_content(product)
        previews = make_previews(product)
        manifest = {
            "productId": product["id"], "version": "1.0", "contentStatus": "refined_complete",
            "qualityStatus": "render_pending", "deliveryStatus": "ready_for_private_delivery_integration",
            "publicDownload": False, "files": built, "previews": previews,
        }
        target_dir = PRIVATE / product["id"] / "1.0"
        (target_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        for f in built:
            render_for_qa(target_dir / f["filename"], QA / "rendered" / product["id"] / f["id"])
        report.append({"product": product["id"], "files": built, "sections": product["sections"], "previews": previews})
    (QA / "build-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({p["product"]: {"pdfs": len(p["files"]), "pages": sum(f["pages"] for f in p["files"])} for p in report}, indent=2))


if __name__ == "__main__":
    main()
