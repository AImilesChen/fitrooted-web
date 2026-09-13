# Chinese cooking and ingredient finder

This release makes Chinese and Chinese-inspired home recipes the default, with 29 recipes in that collection and 48 in all collections. It adds 18 separately authored recipes and corresponding serving illustrations: 4 breakfasts, 8 mains with accompaniments, 4 sides and 2 desserts. The original collection and legacy recipe URLs remain accessible. No claim of a fully nonrepeating month is made.

## Working path

`/knowledge/chinese-wellness/recipes`: enter English or Chinese ingredient names, inspect recognised/unknown input, optionally confirm pantry basics, filter category/main ingredient/time/exclusion, open an actual catalogue recipe. No login, model request or AI quota is used by search. Matching ranks ingredient coverage; it does not promise to recognise arbitrary natural-language instructions or every food. Specific ingredient forms (cod, egg noodles, white mushrooms) are disclosed. Plant preference, seasonal filter and energy sorting remain available under more filters.

AI handoff prepares a reviewable question containing recognised ingredients, matched recipe IDs and missing ingredients. Sending uses the existing consent, five free tasks, subscription quota, scope, model and response validation. Server-side recipe context retrieves at most three known recipes, never trusts user-provided cooking instructions as catalogue evidence. Follow-up questions retain matching recipe context from recent history. Recipe evidence is labelled original cooking instructions, not external scientific claims.

`/knowledge/chinese-wellness/meals`: default Chinese collection yields 21 distinct breakfast/main IDs over seven days. Candidate groups rotate after unused/used ranking to avoid collapsing back to identical leading suggestions. Prior-day main ingredient and same-day cooking method affect generation. This does not guarantee universal variety under restrictive filters.

Up to two optional side/dessert IDs per meal are stored separately from the primary meal. They scale with servings, contribute to shopping totals, survive tab refresh, and are saved/reopened with version snapshots. They cannot replace a validated main meal. Migration 0015 adds an extras JSON column without deleting menus; old rows normalise to empty extras. Existing owner/revision/CSRF rules apply.

## Content basis

18 added ingredient records were extracted from the existing CoFID 2021 workbook, worksheet 1.3 Proximates; all 34 records retain exact food codes. Oil, soy sauce, vinegar and sugar are included where listed; water is extra. Per-serving estimates are not personal daily targets and do not model cooking losses or brand differences.

Research: Made With Lau original recipe collection, Tomato & Eggs, and Steamed Fish; The Woks of Life, “How to Make a Chinese Meal” and “How to Cook a Chinese Meal with Just One Wok”; UK Food Standards Agency, “Cooking your food”, temperature section (70°C for 2 minutes). These informed dish selection, workflow and food handling, not copied text. No book page claims or medicinal effects. FitRooted has not kitchen-tested these original simplified instructions.

Sources consulted:
- https://www.madewithlau.com/collections
- https://www.madewithlau.com/recipes/tomato-and-eggs
- https://www.madewithlau.com/recipes/steamed-fish
- https://thewoksoflife.com/how-to-make-a-chinese-meal/
- https://thewoksoflife.com/how-to-cook-chinese-meal-one-wok/
- https://www.food.gov.uk/safety-hygiene/cooking-your-food

## Validation

154 tests passed, including Chinese/English parsing, unknown ingredients, pantry accounting, exclusions, category filters, AI catalogue context, 21 distinct Chinese meals, owner isolation and extras save/update/reload. Next production build and ESLint passed. Local browser: Chinese example recognised; missing ingredients shown; AI panel opens with article context; adding steamed pear adds 180g pear and 5g sugar; refresh restores extra; 390px viewport has no horizontal overflow and no broken images. Production deployment and live checks are recorded separately after CI completes.

18 illustrations were generated with built-in image_gen, visually checked and converted to WebP in `public/images/wellness`. Prompts and the pumpkin correction are in `docs/chinese-recipe-images.json`. Images are illustrative rather than evidence of physical recipe testing.
