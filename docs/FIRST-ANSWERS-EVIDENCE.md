# First usable reading path — 7 September 2026

## Scope and review disclosure

Five original English general-fitness answers, a searchable directory, relevant source records, source-to-claim links, next steps and correction email. No account, AI inference, payment, health profile or uploaded data is required. AI membership remains disabled.

The authoring and source comparison were AI-assisted. There is **no independent professional or clinical review**, and the site explicitly says this. Publication metadata records this limited method; it must not be described as expert approval. The `approved` rights field means the original factual paraphrases/linking have been assessed for this narrow use; it is not a purchased licence, third-party permission or legal certification.

## Actual sources checked

1. U.S. Department of Health and Human Services, *Physical Activity Guidelines for Americans*, 2nd edition, 2018. Official PDF: https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf
   - 118 PDF pages; printed page numbers in Chapter 4 match PDF page numbers.
   - p.56: adult scope 18–64, aerobic ranges, two strengthening days, all major groups.
   - p.58: aerobic bouts and distribution through the week.
   - p.60: relative-effort talk test and walking without specialist facilities/equipment.
   - p.61: strengthening examples, all major groups, two days; exact original page rendered and inspected.
   - p.62: inactive adults start with short light/moderate periods and build gradually.
   - p.63: initial strengthening can begin one day weekly; body-weight goals vary.
   - Downloaded source SHA256: `0147D4DFC5AE76613A8B8D9D1C95244477527989F1D841845866AE5B5340CDA5`.
   - This is a government guideline handbook, accurately labelled as such. It does not establish a commercial-book library. Only original explanations and links are published; the PDF and its photographs are not hosted by FitRooted.
2. NHS, *Strength exercises*, page reviewed 28 February 2024. https://www.nhs.uk/live-well/exercise/strength-exercises/
   - Introductory stable-chair setup, sit-to-stand example (five repetitions), wall press-up and biceps curl examples.
   - Brief original summaries only, with a link to the original illustrated instructions. No copied illustrations or complete instructional text.

The initially attempted NHS `strength-and-flex-exercise-plan/how-to-improve-strength-flexibility/` URL returned 404 and is **not** used.

## Claims and examples

`lib/first-answers.mjs` contains the individual claim IDs, page/section locations and support notes. Scheduling choices such as Tuesday/Friday, a first learning appointment, backup appointments and buying equipment around a selected movement are labelled as FitRooted examples or applications. They are not quoted recommendations or individually prescribed routines.

Key limits are explicit: a few introductory movements are not a complete whole-body programme; two gym appointments do not automatically meet aerobic targets; guidelines are not day-one entry tests or guaranteed fat-loss formulas; routine restarts do not cover return after illness/injury or other circumstances requiring assessment.

## User path

Homepage → Browse fitness questions → search `I only have 2 days a week` → `two-days-a-week` → Quick answer → What to do next → Check source → official PDF `#page=61`.

All five answers share the publication gate across rendering and retrieval. Draft/withdrawn/unverified records do not become searchable. No-result searches show existing related entries and a reset/browse route, not generated advice. Source withdrawal removes dependent answers on the next build/deployment; live editorial administration is not implemented in this static release.

The search is ranked keyword/synonym matching over five existing records, **not semantic AI or open-ended question answering**. The UI discloses this. Search and answer routes are excluded from optional analytics. The overall site's existing noindex policy is retained pending full commercial launch.

## Verification

Automated tests check ordinary query variants, first-result ranking, unknown-query behavior, source withdrawal, five records' publication metadata, related routes, claimed source anchors, and exclusion of old draft specimens. These checks do not establish professional review or complete PRD fulfilment. Deployment/browser evidence is recorded in project-control.md and the task handoff.
