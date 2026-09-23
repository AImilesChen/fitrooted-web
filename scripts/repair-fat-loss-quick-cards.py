"""Rebuild the six printable cards with text constrained to each card column."""

from pathlib import Path
import base64
import hashlib
import json
import re

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen import canvas


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "product-assets/private/fat-loss-starter-kit/1.0/fat-loss-starter-kit-quick-cards-v1.pdf"
GREEN = HexColor("#123d33")
MUTED = HexColor("#445f57")
PALE = HexColor("#f1f7f3")
CREAM = HexColor("#fbf8f1")
LINE = HexColor("#bed2c8")

CARDS = [
    ("Strength vs Cardio", "Use when you are treating the two activity types as an either/or choice.",
     "Aerobic activity raises breathing and heart rate. Muscle-strengthening activity makes muscles work harder than usual.",
     "Which familiar opportunity fits this week?", "Place one familiar opportunity or one learning appointment in the Planner.",
     "https://fitrooted.com/answers/strength-and-cardio"),
    ("Moderate vs Vigorous", "Use before labelling or increasing the effort of an activity.",
     "Intensity is relative. Breathing, heart rate and the talk test are practical general descriptions.",
     "Do I need individual guidance before increasing effort?", "Record the effort in plain language; leave the category unknown when unsure.",
     "https://fitrooted.com/answers/measure-effort"),
    ("Home vs Gym", "Use when setting and access are blocking the first step.",
     "Home may reduce travel. A gym may provide equipment and staff support.",
     "What is available, familiar and instruction needed?", "Choose one current setting and write the missing support in the Workbook.",
     "https://fitrooted.com/answers/home-equipment"),
    ("Busy Week Backup", "Use when a predictable barrier removes the main option.",
     "Keep one smaller useful option when the main plan does not fit. Record it only if completed.",
     "What smaller option fits the named barrier?", "Write the barrier and backup together on the Busy Week page.",
     "https://fitrooted.com/answers/busy-week"),
    ("Restart After a Break", "Use when the previous schedule no longer matches current life.",
     "Keep what still fits, reduce scope if needed, choose a current restart time and review.",
     "What changed, and what can remain?", "Keep one familiar element and choose one current time.",
     "https://fitrooted.com/answers/restart-after-break"),
    ("Food Label Basics", "Use when comparing two similar products for one defined reason.",
     "Define the products, unit and label value before comparing. One label does not describe a whole eating pattern.",
     "Which stated value am I comparing, and why?", "Write the two products, same unit and one value before deciding.",
     "https://fitrooted.com/answers/food-labels"),
]


def draw_card(pdf, card, number, x, y, width, height):
    title, use, idea, ask, step, url = card
    pdf.setStrokeColor(GREEN)
    pdf.setLineWidth(.75)
    pdf.rect(x, y, width, height, fill=0, stroke=1)
    inner_x = x + 15
    inner_width = width - 30
    pdf.setFillColor(MUTED)
    pdf.setFont("Helvetica-Bold", 8)
    pdf.drawString(inner_x, y + height - 22, f"QUICK CARD {number:02d}")
    pdf.setFillColor(GREEN)
    pdf.setFont("Helvetica-Bold", 17)
    pdf.drawString(inner_x, y + height - 47, title)

    top = y + height - 62
    for label, body, box_height, background in [
        ("USE WHEN", use, 72, CREAM),
        ("KEY IDEA", idea, 90, PALE),
        ("ASK YOURSELF", ask, 72, CREAM),
        ("NEXT STEP", step, 83, PALE),
    ]:
        bottom = top - box_height
        pdf.setFillColor(background)
        pdf.setStrokeColor(LINE)
        pdf.rect(inner_x, bottom + 5, inner_width, box_height - 10, fill=1, stroke=1)
        pdf.setFillColor(GREEN)
        pdf.setFont("Helvetica-Bold", 9)
        pdf.drawString(inner_x + 9, top - 20, label)
        lines = simpleSplit(body, "Helvetica", 9.5, inner_width - 18)
        if len(lines) > 3:
            raise ValueError(f"Card {number} section {label} exceeds its box")
        pdf.setFillColor(MUTED)
        pdf.setFont("Helvetica", 9.5)
        for line_number, line in enumerate(lines):
            pdf.drawString(inner_x + 9, top - 38 - 12 * line_number, line)
        top = bottom

    pdf.setFillColor(GREEN)
    pdf.setFont("Helvetica", 9)
    link_y = y + 68
    pdf.drawString(inner_x, link_y, "Read the related FitRooted answer")
    pdf.setStrokeColor(GREEN)
    pdf.line(inner_x, link_y - 2, inner_x + 141, link_y - 2)
    pdf.linkURL(url, (inner_x, link_y - 4, inner_x + 145, link_y + 12), relative=0)
    pdf.setFont("Helvetica-Bold", 8)
    pdf.drawString(inner_x, y + 49, "MY NOTE")
    pdf.setStrokeColor(LINE)
    for line_y in (y + 34, y + 18):
        pdf.line(inner_x, line_y, inner_x + inner_width, line_y)


def main():
    page_width, page_height = landscape(A4)
    pdf = canvas.Canvas(str(OUTPUT), pagesize=(page_width, page_height), pageCompression=1, invariant=1)
    pdf.setTitle("Fat Loss Starter Kit - Six Quick Reference Cards")
    pdf.setAuthor("FitRooted")
    margin = 42
    gap = 16
    card_width = (page_width - 2 * margin - gap) / 2
    for page_index in range(3):
        pdf.setFillColor(GREEN)
        pdf.setFont("Helvetica-Bold", 10)
        pdf.drawString(margin, page_height - 34, "FITROOTED - CUT OR FOLD ALONG THE CENTRE LINE")
        draw_card(pdf, CARDS[page_index * 2], page_index * 2 + 1, margin, 40, card_width, 500)
        draw_card(pdf, CARDS[page_index * 2 + 1], page_index * 2 + 2, margin + card_width + gap, 40, card_width, 500)
        pdf.setFillColor(MUTED)
        pdf.setFont("Helvetica", 7)
        pdf.drawString(margin, 20, "FitRooted | Fat Loss Starter Kit | v1.0")
        pdf.drawRightString(page_width - margin, 20, str(page_index + 1))
        pdf.showPage()
    pdf.save()
    payload = OUTPUT.read_bytes()
    digest = hashlib.sha256(payload).hexdigest()
    filename = OUTPUT.name

    manifest_path = OUTPUT.parent / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entry = next(file for file in manifest["files"] if file["filename"] == filename)
    entry.update(bytes=len(payload), sha256=digest)
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    catalog_path = ROOT / "lib/commerce-catalog.mjs"
    catalog = catalog_path.read_text(encoding="utf-8")
    line_pattern = r"(?m)^.*id:'fat-loss-quick-cards'.*$"
    old_line = re.search(line_pattern, catalog).group()
    new_line = re.sub(r"sha256:'[0-9a-f]+'", f"sha256:'{digest}'", old_line)
    new_line = re.sub(r"bytes:\d+", f"bytes:{len(payload)}", new_line)
    catalog_path.write_text(catalog.replace(old_line, new_line), encoding="utf-8")

    private_module = ROOT / "lib/kit-files-private.mjs"
    module_text = private_module.read_text(encoding="utf-8")
    header, encoded = module_text.split("export const kitFileBase64=", 1)
    files = json.loads(encoded.strip().removesuffix(";"))
    files[filename] = base64.b64encode(payload).decode("ascii")
    private_module.write_text(header + "export const kitFileBase64=" + json.dumps(files, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{OUTPUT}: {len(payload)} bytes, sha256 {digest}")


if __name__ == "__main__":
    main()
