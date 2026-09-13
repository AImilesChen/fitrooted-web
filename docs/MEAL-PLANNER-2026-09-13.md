# Wellness recipes and weekly menus

Additive implementation of the approved meal-library plan. Existing wellness movement, routines, seasonal pages, AI quotas and separately sold PDFs remain available.

## Delivered functionality

- Public recipe library and 109 recipe/ingredient-combination detail routes (9 existing recipes plus 100 variations using the verified 16-ingredient CoFID collection). These are variations, not 109 independently researched dishes. Original combinations are explicitly not attributed to the referenced book and have not been kitchen-tested.
- Meal, time, plant-only, ingredient exclusion, seasonal inspiration and energy-order browsing. No weight, symptoms or diagnoses collected. Energy ordering is comparison rather than a weight-loss promise.
- Seven-day, three-meal planner with up to five candidate cards per view and more choices. A deterministic recommender uses matching collection and loaded saved history; shortages are disclosed.
- Ingredient quantities, servings, cooking steps, estimated nutrients, allergen statements, storage and internal source references. Original images retained; new combinations use clearly labelled ingredient diagrams, not mismatched dish photographs.
- Twenty-four solar-term routes: original cultural explanations and cooking prompts, with linked meal combinations. Calendar source: https://www.hko.gov.hk/en/gts/time/24solarterms.htm . Months approximate; no local-weather inference. No unverified book pages or medicinal claims.
- D1 meal_plans migration 0014: owner-scoped menu snapshots, revision checks, up to 60 saved weeks; account export includes menus and account deletion cascades. POST endpoint uses existing account/onboarding/origin/CSRF/rate-limit/frozen-account guards.
- Menu and shopping-list printing, temporary shopping check marks. Menu draft retained for up to one hour in sessionStorage only when user chooses sign-in, then restored after login. Return URL is allowlisted.
- Recipe button opens existing AI with reviewed question draft and known article context. No auto-send; existing five-trial/subscription limits retained. No payment changes.

## Validation

- Existing 145 tests passed before added integration tests.
- Four new tests cover 84 unique IDs over four unrestricted weeks, filters, shortage messaging, shopping scaling, owner isolation, stale revisions, snapshot persistence, cascading deletion and authenticated API guards.
- Local browser: five candidates, swapping updates selected meal and shopping list; more choices works; recipe-context AI dialog opens; 390px viewport has no horizontal overflow; library plant-only + 20-minute filter shows 20 options.
- Production build, full lint/test and deployment results recorded in release follow-up.

## Content boundaries

This release makes the full planning flow functional. It does not claim 109 unique culinary traditions, a clinically reviewed diet, kitchen testing, a fully read/cleared book edition, or unique photos for every variation. Recipes are generated deterministically from authored cooking templates and verified ingredient data, not AI-generated per request. Adding genuinely different ingredients/dishes requires source verification and matching visuals. Actual month-wide non-repetition depends on filters and means recipe-combination IDs, not entirely different cooking styles.

## Release and recovery

Publish exact tested commit through existing GitHub workflow. Apply additive D1 migration before worker deploy. Keep prior Worker version available; migration does not remove existing tables. On rollback, keep meal_plans data for the next compatible release rather than deleting it.
