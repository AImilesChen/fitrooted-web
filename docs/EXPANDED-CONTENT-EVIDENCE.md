# Complete first reading collection — source audit, 7 September 2026

## Actual scope and review status

23 answer pages: **20 core + 3 auxiliary Chinese wellness**, preserving the PRD distinction. The original 6 remain. Seventeen original short answers were added. The section-level register contains **52 evidence-linked records**, plus one original planning-only section that is marked unavailable as a standalone evidence record because it has no source claim. These are not 52 books or 52 independent studies.

`lib/knowledge-register.mjs` exports `buildKnowledgeRegister`, `knowledgeRegister` and `contentCoverage` for the editorial interface. Every record retains its actual text, article, exact claims, source location, classification and eligibility. Source withdrawal cascades through eligibility. **Independent professionally reviewed records: 0.** Review here means AI-assisted comparison with public primary-source guidance, not human clinical approval. A production release must describe that limitation accurately.

## Sources inspected this task

| Source | Exact scope checked | Used for |
|---|---|---|
| [HHS Physical Activity Guidelines, 2nd edition](https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf) | Printed/PDF pages 56, 58, 60, 61, 62, 63 in previously downloaded official PDF | Adult activity categories, short bouts, talk test, gradual starting, stretching, warm-up/cool-down, weight-management limitations, tai chi classification |
| [CDC What Counts](https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html) | Aerobic activity; How do you know what is right for you?; Muscle strengthening | Relative effort and varied activity formats |
| [CDC Barriers](https://www.cdc.gov/physical-activity-basics/overcoming-barriers/index.html) | Lack of time; Weather conditions | Practical backup options, not a fixed prescribed schedule |
| [CDC Social Supports](https://www.cdc.gov/physical-activity/php/strategies/social-supports.html) | Overview; Walking or other activity groups | Buddy/group support, not universal effectiveness |
| [NHS Walking](https://www.nhs.uk/live-well/exercise/walking-for-health/) | Before you start; What if I’m not very active? | Comfortable supportive footwear and gradual walking distance |
| [NHS Balanced Diet](https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/) | Food groups in your diet | General food-group variety only; excludes clinical diets and calorie/portion prescription |
| [NHS Food Labels](https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/how-to-read-food-labels/) | Back/side labels; Front labels | UK comparison units and serving-size interpretation; not a universal global labelling rule |
| [NCCIH Tai Chi](https://www.nccih.nih.gov/health/tai-chi-what-you-need-to-know) | What is tai chi? | Cultural origin and components only; no clinical outcome sections republished |
| [NCCIH Qigong](https://www.nccih.nih.gov/health/qigong-what-you-need-to-know) | What is qigong and how does it work?; Is qigong the same as tai chi? | Active/meditative forms and Baduanjin as an example; no treatment claims |

The HHS remote PDF exceeded the web tool size limit. The existing official local PDF at `../FitRooted-knowledge-evidence-2026-09-07/hhs-guidelines.pdf` was read directly with bundled pypdf, checking those six actual pages. Existing page images 61/62 remain in that evidence folder. A guessed CDC `/adding-adults/overcoming-barriers.html` URL returned 404 and is **not** used; the working official URL above was opened and read. Failed MyPlate/NIDDK fetches are not used as evidence.

Public pages were checked online with the web tool on the date above. NHS walking displays a last-review date in 2022 and a passed next-review date; no claim that it was clinically reviewed in 2026 is made. NHS labels displays 30 June 2026. The registry’s checked date describes our access, not the publisher’s review date.

## Newly added routes

Core: `/answers/short-workouts`, `/answers/walking-start`, `/answers/measure-effort`, `/answers/busy-week`, `/answers/exercise-buddy`, `/answers/track-without-weight`, `/answers/realistic-fat-loss`, `/answers/balanced-meals`, `/answers/food-labels`, `/answers/progress-gradually`, `/answers/choose-enjoyable-exercise`, `/answers/warm-up-cool-down`, `/answers/stretching-role`, `/answers/desk-movement-breaks`.

Auxiliary: `/answers/beginner-tai-chi`, `/answers/qigong-basics`, `/answers/wellness-in-routine`.

## Important boundaries

- No commercial book has been silently substituted with an alleged full reading. The Fogg article still explicitly relies on the author’s public explanations; HHS is an official guideline handbook.
- This collection expands practical question coverage. It does **not** satisfy a claim to have deeply interpreted several commercial books. Additional licensed/accessed book editions still need separate evidence work.
- Each application example is labelled FitRooted. Sources support only attributed facts, not our exact illustrative calendars or wording.
- Chinese wellness is optional cultural/activity education; no detoxification, energy diagnosis, herbs, supplements, treatment or rehabilitation instructions.
- Article visibility and AI evidence eligibility fail closed on unavailable referenced sources. The generated section register deliberately retains the AI-assisted review label.
- Tests verify metadata, coverage, links and withdrawal behaviour; tests do not establish professional health review or user comprehension.

## Editorial implementation and integration audit

Added `migrations/0007_editorial.sql`, `lib/editorial-store.mjs`, `lib/editorial-sources.mjs`, `lib/editorial-api.mjs`, and `components/editorial-admin.jsx`.

- Articles: immutable draft revisions, explicit editor source/rights/scope confirmation, separate publication, version reload into a new draft, withdrawal/restoration.
- Sources: editable bibliography and actual access/usage basis, immutable draft revisions, **pending** rights on draft, separate explicit review and publication, independent withdrawal/restoration. A different source origin needs a new source ID so old claim URLs are not silently replaced. Publishing a source edit does not clear a withdrawal.
- Administrators: `ADMIN_EMAILS` allowlist checked against the verified Google account; an empty list denies everyone. No client flag grants access. Every write checks origin, session, CSRF and rate limits.
- Reader feedback: anonymous fixed category + article slug only, with origin checking and hashed-IP rate limiting. No free health narrative is collected. Admin can resolve or dismiss with a reason. Queue reads do not expose reporter identifiers.
- `loadEditorialContent(db)` returns effective `{knowledgeNodes,sources}`; `loadEditorial(db)` is an alias returning `{nodes,sources}`. Database errors throw instead of silently restoring old static content.
- `editorialRevision(db)` reads the singleton global revision. SQL triggers advance it for article/source version/head/control changes. The main AI handler must use this revision in its final commit guard to handle withdrawal during generation.
- Admin source/article review is a site-editor review, not independent professional review. Knowledge records distinguish that status from the initial AI-assisted comparison.

Tests run: 7 editorial integration tests using real in-memory SQLite, plus 3 expanded-content tests, 3 knowledge tests; all 13 passed. The separate AI-context/editorial tests also passed earlier. ESLint passed for the new modules and modified source display/metadata. These tests cover default-deny access, origin/CSRF, immutable draft/review/publish transitions, stale revisions, pending source rights, origin protection, source withdrawal affecting search and AI, anonymous fixed-choice feedback and fail-closed database errors.

Root integration was reviewed by source inspection in this subtask. It loads the D1 editorial snapshot for SSR reading, search API and AI retrieval. Source descriptions were corrected to distinguish official guidance, author webpages, research and books; traditional context has a separate label. Dynamic answer/source metadata now uses the effective editorial snapshot, including database-created slugs and unavailable-content metadata. This is **not** a browser-based visual audit or proof of production deployment.

Search quality findings were repaired in `lib/content-gate.mjs`: `publicSearch` now requires substantial coverage of meaningful query terms, with low weight for broad fitness vocabulary. Grammar words do not create matches. `relatedSearch` returns weaker topical reading separately and is not used for AI evidence selection. Phrase matches improve ranking but cannot bypass missing substantive terms. The index remains title/description/keywords; indexing warning/example text could incorrectly make a calorie disclaimer look like a calorie prescription answer, so that expansion was deliberately avoided.

`tests/search-quality.test.mjs` covers supported plain-language questions, seven unsupported intentions (including pre-run meals, night-shift sleep, local gyms, calorie comparisons and personal calorie amounts), separate weaker results, withdrawal and adding genuinely relevant new content. No query blacklist is used: a new relevant source-linked article can satisfy a formerly unsupported question. All 23 full article titles independently return their own article first. Twelve search/knowledge/AI-context tests passed after final language normalisation; the other editorial tests previously passed. This is still lexical retrieval and not a general semantic question-answering guarantee.

Integration points passed to the lead agent: retain source `checked_at` in the public projection and use the global editorial revision in the AI commit transaction. Neither additional commercial-book reading nor independent human professional review was completed by this implementation.
