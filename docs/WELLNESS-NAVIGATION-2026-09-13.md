# Wellness section navigation correction — 2026-09-13

Problem: all four photo tiles opened the same three-step questionnaire with a different goal query. Category labels promised browsable sections, so this concealed the existing menu and seasons functionality.

Changed paths:
- Gentle movement → /knowledge/chinese-wellness/movement (six published answers, two selectable actions)
- Everyday meals → /knowledge/chinese-wellness/meals (existing recipe/menu tool)
- Daily routines → /knowledge/chinese-wellness/routines (four published answers, two selectable actions)
- Seasons & culture → /knowledge/chinese-wellness/seasons (existing seasonal collection)

The two new public collection pages include substantive article previews, source links through the answers, action steps, save/AI controls, and sibling navigation. Action widgets remount when the selected action changes, preventing stale confirmation state. Content remains publication-gated. The original three-step questionnaire is optional and retains its existing URL and behavior. Tile descriptions clarify the destination before clicking.

Validation: 145 tests and production build passed. Browser clicked all four home tiles and verified different content pages, switched actions in both new collections, checked desktop and 390px mobile layout (375px content width, no overflow). No real account record or AI task submitted. Existing full-route deployment audit includes both new public routes.
