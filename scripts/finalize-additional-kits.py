from __future__ import annotations

import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "tmp" / "pdfs" / "additional-kits" / "build-report.json"

PRODUCT_META = {
    "beginner-strength-kit": {
        "title": "Beginner Strength Kit",
        "kind": "kit",
        "amountCents": 1200,
        "bestFor": "Adults beginning or returning to strength training who want to learn before building a routine.",
        "summary": "A practical learning system for choosing a setting, understanding movement categories and reviewing early strength practice.",
        "spreadsheet": {
            "id": "strength-digital-tracker",
            "role": "spreadsheet",
            "title": "Digital Strength Tracker",
            "filename": "beginner-strength-kit-tracker-v1.xlsx",
            "purpose": "Keep searchable learning, planning, strength and question records in six linked worksheets.",
        },
        "tools": {"spreadsheetTabs": ["Overview", "Learning Log", "Weekly Plan", "Strength Log", "Review", "Questions"]},
    },
    "consistency-restart-kit": {
        "title": "Consistency & Restart Kit",
        "kind": "kit",
        "amountCents": 900,
        "bestFor": "Adults restarting after a break or adapting a routine around recurring real-life barriers.",
        "summary": "A barrier, backup-plan and restart system built around honest records and one practical change at a time.",
        "spreadsheet": {
            "id": "consistency-digital-tracker",
            "role": "spreadsheet",
            "title": "Digital Consistency and Restart Tracker",
            "filename": "consistency-restart-kit-tracker-v1.xlsx",
            "purpose": "Keep barrier events, main and backup plans, restart attempts, weekly reviews and questions in six linked worksheets.",
        },
        "tools": {"referenceCards": ["Missed action", "Busy week", "Longer break", "Repeated barrier", "Weekly review"], "spreadsheetTabs": ["Overview", "Barrier Log", "Main and Backup", "Restart Log", "Weekly Review", "Questions"]},
    },
    "planning-progress-kit": {
        "title": "12-Week Planning & Progress Kit",
        "kind": "toolkit",
        "amountCents": 700,
        "bestFor": "Adults who already know the activities they want to do and need a clear planning and record system.",
        "summary": "A printable and editable twelve-week system for plans, activity records and practical reviews.",
        "spreadsheet": {
            "id": "planning-digital-tracker",
            "role": "spreadsheet",
            "title": "Digital 12-Week Tracker",
            "filename": "planning-progress-kit-tracker-v1.xlsx",
            "purpose": "Keep weekly plans, completed activity, strength records, reviews and questions in one editable workbook.",
        },
        "tools": {"spreadsheetTabs": ["Overview", "Weekly Plan", "Activity Log", "Strength Log", "Reviews", "Questions"]},
    },
}


def file_record(product_id: str, spec: dict) -> dict:
    path = ROOT / "product-assets" / "private" / product_id / "1.0" / spec["filename"]
    data = path.read_bytes()
    return {
        "id": spec["id"],
        "role": spec["role"],
        "title": spec["title"],
        "format": spec.get("format", "XLSX"),
        "pages": spec.get("pages"),
        "filename": spec["filename"],
        "purpose": spec["purpose"],
        "deliveryStatus": "ready",
        "public": False,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
    }


def sql_value(value):
    if value is None:
        return "NULL"
    if isinstance(value, int):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


report = json.loads(REPORT.read_text(encoding="utf-8"))
products = []

for item in report:
    product_id = item["product"]
    meta = PRODUCT_META[product_id]
    files = list(item["files"])
    if meta.get("spreadsheet"):
        files.append(file_record(product_id, meta["spreadsheet"]))
    source_ids = sorted({source_id for section in item["sections"] for source_id in section["sourceIds"]})
    product = {
        "id": product_id,
        "slug": product_id,
        "sku": f"{product_id}-v1",
        "title": meta["title"],
        "kind": meta["kind"],
        "status": "content_ready",
        "visibility": "hidden",
        "bestFor": meta["bestFor"],
        "summary": meta["summary"],
        "version": "1.0",
        "amountCents": meta["amountCents"],
        "currency": "usd",
        "files": files,
        "sections": item["sections"],
        "tools": meta["tools"],
        "previews": item["previews"],
        "sourceIds": source_ids,
    }
    products.append(product)
    manifest = {
        "productId": product_id,
        "title": meta["title"],
        "version": "1.0",
        "contentStatus": "refined_complete",
        "qualityStatus": "rendered_link_checked_and_formula_verified",
        "deliveryStatus": "ready_for_private_delivery_integration",
        "visibility": "hidden",
        "publicDownload": False,
        "files": files,
        "sections": item["sections"],
        "previews": item["previews"],
    }
    manifest_path = ROOT / "product-assets" / "private" / product_id / "1.0" / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    content_lines = [
        "---",
        f"product_id: {product_id}",
        "version: 1.0",
        "content_status: refined_production_files_complete",
        "quality_status: user_centered_rendered_link_checked_and_formula_verified",
        "sales_status: hidden_until_multi_product_checkout",
        "---",
        "",
        f"# {meta['title']}",
        "",
        meta["summary"],
        "",
        "## Best for",
        "",
        meta["bestFor"],
        "",
        "## Files",
        "",
    ]
    for file in files:
        content_lines.append(f"- **{file['title']} ({file['format']})** - {file['purpose']}")
    content_lines += ["", "## Sections", ""]
    for section in item["sections"]:
        content_lines += [f"### {section['title']}", "", section["purpose"], ""]
    content_lines += [
        "## Content boundaries",
        "",
        "- General adult fitness education and organisation tools.",
        "- No diagnosis, treatment, individual exercise prescription or guaranteed outcome.",
        "- Planned activity, page views and saved notes are never treated as completed activity.",
        "- Source references support general concepts; FitRooted worksheets are original applications.",
        "",
    ]
    (ROOT / "content" / "products" / f"{product_id}-v1.md").write_text("\n".join(content_lines), encoding="utf-8")

module = "export const additionalCommerceProducts=" + json.dumps(products, indent=2) + ";\n"
(ROOT / "lib" / "additional-commerce-products.mjs").write_text(module, encoding="utf-8")

sql = [
    "PRAGMA foreign_keys = ON;",
    "",
    "-- The files are complete and verified, but visibility stays hidden until the shared checkout and private delivery flow is ready.",
]
for product in products:
    sql += [
        f"UPDATE commerce_products SET status='content_ready', visibility='hidden', updated_at='2026-09-21T00:00:00.000Z' WHERE id={sql_value(product['id'])};",
        f"UPDATE commerce_product_versions SET release_status='content_ready', release_notes='Complete verified private files; checkout and entitlement activation remain a separate release step.' WHERE product_id={sql_value(product['id'])} AND version='1.0';",
    ]
    for index, file in enumerate(product["files"], 1):
        values = [file["id"], product["id"], "1.0", file["role"], file["title"], file["format"], file["filename"], file["pages"], "ready", 0, index, file["sha256"], file["bytes"]]
        sql.append("INSERT OR REPLACE INTO commerce_product_files(id,product_id,product_version,role,title,format,filename,pages,delivery_status,public_download,sort_order,sha256,bytes) VALUES(" + ",".join(sql_value(value) for value in values) + ");")
    for section_index, section in enumerate(product["sections"], 1):
        values = [product["id"], "1.0", section["id"], section["title"], section["purpose"], section_index]
        sql.append("INSERT OR REPLACE INTO commerce_kit_sections(product_id,product_version,section_id,title,purpose,sort_order) VALUES(" + ",".join(sql_value(value) for value in values) + ");")
        link_index = 1
        for link_type, ids in (("knowledge", section["knowledge"]), ("source", section["sourceIds"])):
            for link_id in ids:
                link_values = [product["id"], "1.0", section["id"], link_type, link_id, link_index]
                sql.append("INSERT OR REPLACE INTO commerce_content_links(product_id,product_version,section_id,link_type,link_id,sort_order) VALUES(" + ",".join(sql_value(value) for value in link_values) + ");")
                link_index += 1
    sql.append("")

(ROOT / "migrations" / "0026_additional_kit_content.sql").write_text("\n".join(sql), encoding="utf-8")
print(json.dumps({product["id"]: {"files": len(product["files"]), "sections": len(product["sections"])} for product in products}, indent=2))
