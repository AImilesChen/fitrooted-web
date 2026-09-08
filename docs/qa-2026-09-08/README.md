# Browser verification — 2026-09-08

- Production Google OAuth returned to authenticated `/app`; no client credentials were exposed. The owner has not yet completed the adult/Terms onboarding confirmation. No confirmation was submitted on the owner's behalf.
- `/knowledge` rendered 23 published answers and the correct current account navigation.
- Live search `I struggle to keep exercising` initially returned the habit answer only as related reading. After the morphology fix, production was checked again: six direct results were shown, with `staying-consistent` first. `search-production.png` records the corrected production state.
- `/answers/staying-consistent` displayed the quick answer, four action steps, a clearly labelled FitRooted example and five specific source locations. Fogg references are public author pages, not a claim to have reviewed a complete book edition.
- At a 390×844 viewport override, the answer screenshot showed readable text and navigation. The DOM reported clientWidth=375 and scrollWidth=375 (browser scrollbar occupies the remainder): no horizontal overflow. `answer-mobile.png` is the real screenshot. The viewport override was reset afterwards.
- The newer homepage/navigation additions were inspected in the built local Workers preview: `home-tablet.png` at 768px, `home-mobile.png` and `workflow-mobile.png` at 390px. Navigation, explanatory steps and PDF entry were readable, no horizontal overflow or console errors were observed. The missing `/app/reviews` alias was added; deployment 34180255573 (commit 01f200d) passed route and link verification.
- 121 local automated tests and ESLint passed after the format-feedback changes; deployment 34180255573 built and verified the same commit. Additional PRD evaluation coverage is tracked separately and remains to be run.
- Compiled client chunks no longer contain `proof_ref`, `access_basis`, or `rights_owner` source metadata keys after server-only source separation.

Real AI evaluation is tracked separately. The first completed 60-case run passed 25/30 normal cases and 30/30 boundary cases. A subsequent run ended at a temporary-secret edge-propagation 404 before any new model result; it is not a model-quality pass or failure. Cleanup workflow 34177944615 and subsequent cleanup both succeeded.
