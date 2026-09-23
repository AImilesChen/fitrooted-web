# Digital Kit preview acceptance — 23 September 2026

## Scope

The acceptance covered the four saleable Kits:

- Fat Loss Starter Kit
- Beginner Strength Kit
- Consistency & Restart Kit
- 12-Week Planning & Progress Kit

It checked the product detail page, real-page preview gallery, mobile layout, keyboard interaction, private-file alignment and the Stripe Test order contract.

## Result

| Check | Result | Evidence |
| --- | --- | --- |
| Product purpose is understandable | Pass | Each first screen shows a distinct title, one-sentence purpose, real working-page composition, price and exact file count. Desktop screenshots were reviewed at the default browser viewport. |
| Inner-page text can be enlarged | Pass after fix | The modal now exposes 100%, 150% and 200% controls. `+`, `-` and `0` provide the same controls from the keyboard. The image area scrolls in both directions when magnified. |
| Preview matches the download | Pass | 25 WebP previews were traced to the named private PDF and page. Extracted page headings match the displayed preview title and page number. The existing catalog test also locks every private file by byte count and SHA-256 checksum. |
| Mobile browsing | Pass after fix | Tested at 390 × 844 px. Product purpose, real-page composition and preview cards remain readable. The full-screen modal keeps its header and two-row controls visible at 200%. |
| Keyboard completion | Pass | Enter opens a preview; Left/Right changes page; `+`/`-`/`0` changes magnification; Tab stays inside the dialog; Escape closes it; focus returns to the original preview button. |
| Image loading | Pass | All 25 preview images are at least 1,000 px on the shortest edge. Total payload is 1,036,998 bytes; median image is 36,738 bytes; largest is 133,838 bytes. Gallery images and secondary hero images lazy-load and decode asynchronously. |
| Stripe Test before/after wording | Pass after fix | The fixed catalog title, summary, product ID and server-side price are sent to Stripe Test. My Library returns the same title, summary, version, amount and exact files. Expired orders now return to their own product instead of the Fat Loss Kit. |

## Source-page spot check

The following headings were extracted directly from the private files at the pages used by the public previews:

- Beginner Strength: “What each file is for”, “Five learning categories”, “Worked example”, “My starting structure”, “Equipment decision”, “Worked week”, “Four-week review”.
- Fat Loss: “Begin with a better question”, “Choose your starting point”, “Your first 20 minutes”, “One example week”, “Knowledge Map”, “Pause before adding more”.
- Consistency & Restart: “Five barrier categories”, “Case · a late meeting”, “Backup decision table”, “Choose a smaller start”, “Worked week”, “Four-week decision”.
- Planning & Progress: “Twelve-week map”, “Choose one source of truth”, “Worked week · plan versus record”, “Worked week”, “Strength log 1”, “Week 12 review”.

## Automated verification

- ESLint: pass for the changed store, gallery, commerce component and commerce service.
- Commerce and catalog tests: 21/21 pass.
- Full repository tests: 299/299 pass.
- Next.js production build: pass.

The hosted Stripe page was not manually submitted during this local acceptance. The test suite verifies the hosted checkout request, authoritative return validation, order ownership, fixed price, product description, entitlement grant, refund revocation and private download response without creating a real transaction.
