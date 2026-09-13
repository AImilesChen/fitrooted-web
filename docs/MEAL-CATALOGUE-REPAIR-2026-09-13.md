# Menu usability repair — 2026-09-13

The former library exposed 100 ingredient permutations alongside nine authored recipes. The picker restarted at the first five choices for every day and used an identical lunch/dinner list. Those counts did not represent a diverse recipe library.

## Delivered implementation

- 30 illustrated main catalogue entries: 10 breakfasts and 20 lunch/dinner dishes. Twenty-one newly authored recipes add pancakes, steamed custard, stuffed vegetables, patties, frittata, rice bake, tray roast and soups with individual methods, ingredient quantities and nutrition calculated from the existing CoFID records.
- 21 new individual AI-generated serving illustrations, compressed to 960px WebP; prompts and asset mapping: `meal-image-prompts.json`. Images illustrate presentation and do not document kitchen testing.
- The 100 permutations remain addressable for historical menus and URLs but are excluded from the main library, menu generation and seasonal cards. Vegetable substitution guidance is in recipe details.
- Each day/meal has a rotated candidate order. Dishes unused in the week come first; the other meal on that day is placed near the end. Search, result count, previous/next five and show-all expose the full collection.
- The unrestricted weekly generator chooses 21 different dishes. Across saved weeks it prioritises less-used recipes and explicitly reports repeats. Thirty dishes cannot promise a month without repetition; expanding the independently reviewed recipe collection remains an open content requirement, not a completed claim.
- Editable seven-day overview, chosen-dish picture, ingredients/steps, scaled shopping list, ingredient conflict notice and print-only menu/list.
- Current Monday initialised automatically; selecting another date normalises to its Monday. One-hour tab working copy survives refresh and sign-in. Cloud saving is explicit, supports reopening/editing and uses owner-scoped revisions.
- Saving an existing week retains previous recipe snapshots for retained dish IDs. Legacy records remain valid. No schema migration or deletion of existing customer menus.

## Verification

- Local lint, Next production build and 150 tests passed before release.
- Browser: lunch/dinner/day candidates differ; show-all exposes 20 main dishes; search finds stuffed dishes; selection updates the right meal; shopping amounts double at two servings; refresh restores the chosen dish and servings.
- All 21 new images visually inspected against their recipes. Carrot soup preparation adjusted to retain heated tofu cubes matching its illustration; congee instructions now match its fully cooked halved egg illustration.
- Deployment and live account save/reload results are recorded separately after release.

## Source boundaries

Cooking directions are original editorial recipes, not reproduced from a book or physically kitchen-tested. CoFID supports the ingredient estimates; NHS Eatwell Guide supports general food-group context; FSA guidance supports cooking/storage notes. No therapeutic effects, personalised energy targets or medical claims are made. Seasonal associations are editorial suggestions, not claims taken from 《跟着节气过生活》.

Sources checked: https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/ and https://www.food.gov.uk/sites/default/files/media/document/sfbb-childminders-pack-reheating.pdf .
