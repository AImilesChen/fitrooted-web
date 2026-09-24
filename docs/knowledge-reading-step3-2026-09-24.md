# Knowledge step 3: make answers easier to read

Scope: local Knowledge article and locked-preview pages. Search ranking, publication gates, Membership entitlements, prices, Stripe mode and the homepage were not changed in this step.

## Reading order

- Complete answers now lead with the direct answer and scope, followed by a compact at-a-glance view, concrete steps and one example. Detailed explanation, pitfalls and a next action follow. Sources and editorial method remain available after the answer rather than interrupting it.
- The article sidebar points to actions, example, explanation, sources and follow-up by section anchor. On narrow screens, one persistent save action remains instead of duplicating the button near the title.
- Locked preview articles show the short answer (where that preview is allowed) and the appropriate free-sample or Membership route first. The source preview is an optional disclosure below the access choice. Member-only articles still expose only their existing topic description.
- Removed a repeated food-label calculation from the early example; the detailed invented-label calculation remains in the explanation. Replaced a generic “schedule” source note that was inaccurate for non-exercise topics.

## Verification

- Browser checks at desktop width covered a complete public routine article, a public food-label article, a locked free-sample preview and a member-only preview. The direct answer is visible near the top; source detail is lower and collapsible.
- At 390 px mobile width, the public answer and locked preview remained readable, with no horizontal overflow. Native source disclosure opened with Enter. Viewport was reset afterward.
- `npm run lint`, `npm test` (315/315), `npm run build` and `git diff --check` passed after the final edit.

This step is implemented in the local workspace. It has not been deployed to production.
