# Knowledge article launch standard

Every Knowledge answer must pass all three questions before release. One “no” means the answer is unfinished and the release check must fail.

1. Can the user get the complete answer without opening an external website?
2. After reading, does the user know exactly what to do today?
3. If execution becomes difficult, does the article explain how to adjust?

## What the release check requires

### Complete answer

- A direct answer before source material.
- At least four ordered actions, three explanatory sections and one worked example.
- Three usable versions or choices in the practical guide.
- The core answer must not tell the reader to open a named external website or original source in place of answering.

Sources remain visible after the practical answer so readers can verify it, but they are not a substitute for the answer.

### Today’s action

- A named “do this today” section with at least four concrete steps.
- Every step must describe an action rather than an abstract principle.
- At least three observable completion checks so the reader knows when to stop.

### Difficulty adjustment

- At least four specific “when this happens” situations.
- Every situation must include a concrete adjustment.
- Adjustments must preserve honest recording and must not turn general guidance into individual medical advice.

## Release behaviour

`scripts/check-knowledge-release.mjs` evaluates every published Knowledge answer with `assessKnowledgeLaunchStandard`. Any failed question becomes a release problem and blocks the verified deployment workflow.

The automated check enforces the minimum structure. Editorial review is still responsible for clarity, factual accuracy, source scope, safety and whether the proposed actions genuinely answer the title.
