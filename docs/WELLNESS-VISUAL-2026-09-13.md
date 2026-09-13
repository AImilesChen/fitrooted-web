# Wellness visual implementation — 2026-09-13

## Scope
Approved wellness home, action result and menu directions are implemented in the existing application. White/forest-green/lime tokens and the established navigation remain. This is an additive visual release; no payment flags, AI quotas, database schemas or medical claims were added.

- Home: daylight activity hero, four photo/icon entry points, three-step journey, meal feature, seasonal image navigation, readable article links.
- Results: primary action heading, photo, numbered illustrated steps, simpler alternative, source and AI routes. Original save confirmation and account checks retained.
- Menu: nine base-recipe photos, interactive 21-meal overview, one-day mobile view, recipe switching, servings, ingredient alternatives, collapsible methods, checked shopping list. Print includes every selected recipe with methods expanded.
- Seasons: four local image choices with active-state indicator.
- Plan: seven-day calendar and completion meter derived only from saved records. Empty dates show no saved action, never simulated progress.
- Articles: wellness-related imagery, numbered steps and book icons on source cards. Exact source locations and internal links preserved.
- 18 locally hosted WebP assets; original generated PNGs archived outside source repository. Reduced-motion override and responsive layouts included.

## Design QA
References: `../养生视觉样板-2026-09-13/01-养生首页.png`, `02-行动结果页.png`, `03-七天菜单页.png`.
Browser evidence: `../research-fitrooted/wellness-{home,menu,result}-desktop.png`, `wellness-steps-desktop.png`, `wellness-article-desktop.png`, `wellness-{home,menu,result}-mobile.png`.

Compared source images and implementation captures in the same model image input. References are full-page concepts at differing source widths; implementation evidence is 1280 CSS px desktop region captures and 390 CSS px mobile captures (15px scrollbar). Therefore this is composition/visual-direction QA, not a claimed pixel-exact match. Focused browser inspection covered hero, entry points, steps, menu, recipe details and article image. Full-page capture was unavailable; region screenshots were used instead.

Iteration 1 findings:
- P2: result repeated the questionnaire heading/privacy introduction before the actual result. Removed in result state and promoted action to h1.
- P2: generic step icons were too visually sparse relative to the approved illustrated examples. Added time/reading/record illustrations and relevant scenario photography; retained numbered text and icons for clarity.
- Build blockers: two unavailable Phosphor export names replaced with supported Basket and Tree.

Post-fix inspection: compact result header, illustrated step sequence and real food photos readable without horizontal overflow. Desktop/menu and mobile/home/result captures checked. Mobile menu displays three meals for the selected day; tapping Day 3 shows that day's actual entries.

Intentional differences: original full navigation/functions retained; approved mock recipe inventions, medicinal-sounding handwritten slogans and decorative nutrition suggestions were not copied. Actual stored recipe names and checked source text determine copy. Selecting a picture navigates/selects real content. Food photos are illustrative base recipes, not evidence of preparation or portion size. Article quick answers precede imagery. Illustrations explain planning, not exercise technique.

Validation: final lint, 144 existing tests and production build passed. Deployment is tracked separately in the release receipt. Browser verified servings 1→2, Day 2 breakfast→apple oats (100g oats/400g milk/240g apple), expanded methods, mobile Day 3, autumn→winter and local anonymous action-result flow. No real user records or AI tasks were submitted. Authenticated calendar persistence and OS print-dialog output were not re-tested in this visual pass.

