"""Check every delivered Kit PDF page for empty text and obvious layout overflow."""

from collections import Counter
from pathlib import Path
import json

import pdfplumber


ROOT = Path(__file__).resolve().parents[1] / "product-assets/private"
KITS = ("fat-loss-starter-kit", "beginner-strength-kit", "consistency-restart-kit", "planning-progress-kit")


def overlap_ratio(a, b):
    horizontal = min(a["x1"], b["x1"]) - max(a["x0"], b["x0"])
    vertical = min(a["bottom"], b["bottom"]) - max(a["top"], b["top"])
    if horizontal <= 1 or vertical <= 1:
        return 0
    a_area = (a["x1"] - a["x0"]) * (a["bottom"] - a["top"])
    b_area = (b["x1"] - b["x0"]) * (b["bottom"] - b["top"])
    return horizontal * vertical / min(a_area, b_area)


def audit_page(page):
    words = page.extract_words(x_tolerance=1.5, y_tolerance=3)
    outside = [word["text"] for word in words if word["x0"] < -1 or word["x1"] > page.width + 1 or word["top"] < -1 or word["bottom"] > page.height + 1]
    collisions = []
    for index, word in enumerate(words):
        for other in words[index + 1:]:
            if overlap_ratio(word, other) > .25:
                collisions.append((word["text"], other["text"]))
                if len(collisions) >= 10:
                    break
        if len(collisions) >= 10:
            break
    text = " ".join(word["text"] for word in words)
    content_words = [word for word in words if page.height * .08 < word["top"] and word["bottom"] < page.height * .9]
    last_content = max((word["bottom"] / page.height for word in content_words), default=0)
    graphic_objects = [item for kind in ("rects", "lines", "curves", "images") for item in getattr(page, kind)
                       if .08 * page.height < item.get("top", 0) < .9 * page.height
                       and item.get("bottom", page.height) < .9 * page.height
                       and not (item.get("width", 0) > .9 * page.width and item.get("height", 0) > .9 * page.height)]
    last_visual = max([last_content] + [item["bottom"] / page.height for item in graphic_objects])
    return {"chars": len(text), "last_content": round(last_content, 3), "last_visual": round(last_visual, 3), "outside": outside[:10], "collisions": collisions}


def main():
    report = []
    for kit in KITS:
        for path in sorted((ROOT / kit / "1.0").glob("*.pdf")):
            with pdfplumber.open(path) as document:
                pages = [audit_page(page) for page in document.pages]
            report.append({"kit": kit, "file": path.name, "pages": len(pages),
                           "thin": [{"page": number, "chars": item["chars"]} for number, item in enumerate(pages, 1) if item["chars"] < 70],
                           "short": [{"page": number, "chars": item["chars"], "last_content": item["last_content"]} for number, item in enumerate(pages, 1) if item["last_content"] < .63],
                           "visually_short": [{"page": number, "chars": item["chars"], "last_visual": item["last_visual"]} for number, item in enumerate(pages, 1) if item["last_visual"] < .63],
                           "outside": [{"page": number, "words": item["outside"]} for number, item in enumerate(pages, 1) if item["outside"]],
                           "collisions": [{"page": number, "examples": item["collisions"]} for number, item in enumerate(pages, 1) if item["collisions"]]})
        print(f"Audited {kit}", flush=True)
    summary = Counter({"files": len(report), "pages": sum(item["pages"] for item in report),
                       "thin_pages": sum(len(item["thin"]) for item in report),
                       "short_pages": sum(len(item["short"]) for item in report),
                       "visually_short_pages": sum(len(item["visually_short"]) for item in report),
                       "outside_pages": sum(len(item["outside"]) for item in report),
                       "collision_pages": sum(len(item["collisions"]) for item in report)})
    output = Path(__file__).resolve().parents[1] / "tmp/pdfs/kit-audit.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"summary": summary, "files": report}, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))
    print(output)


if __name__ == "__main__":
    main()
