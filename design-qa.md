# Knowledge visual foundation and core templates — design QA

## Target

- Specification: `优化方案/fitrooted_knowledge_plan_v1_1.md`
- Routes: `/knowledge` and `/answers/strength-and-cardio`
- Scope: phase 1 visual foundation and core templates

## Desktop verification

- The Knowledge hero follows the requested 60/40 information-and-visual composition.
- Common questions render in three columns, topic cards in a 2 × 2 grid, and knowledge cards in three columns.
- Topic imagery uses functional visual symbols rather than generic stock photography.
- The three knowledge-card types are visibly distinct: Key Idea, Source, and Action.
- Every displayed source card resolves to a published answer, a checked source, and an exact source location.
- The answer template separates Quick Answer, Visual Summary, Source Evidence, FitRooted interpretation, Practical Application, and Related Knowledge.
- The desktop article layout uses a readable main column plus a compact sticky article-tools rail.

## Mobile verification

- Checked at 390 × 844 CSS pixels.
- The Knowledge home and answer page both render in one column.
- No horizontal overflow was detected (`scrollWidth` equals `clientWidth`).
- Article tools are hidden on compact viewports so the question and answer remain first in reading order.
- Keyboard focus styles and reduced-motion behavior are present.

## Content and integrity checks

- Visual summaries use existing verified editorial claims and source records.
- Source-supported facts and FitRooted interpretation use separate visual blocks and labels.
- Save controls are not exposed before the real save workflow is implemented.
- No placeholder or generated stock-style photography is used in this phase.

## Automated verification

- ESLint: passed.
- Test suite: 232 tests passed.
- Knowledge visual data tests: source resolution and checked-source mapping passed.
- Production build: recorded after final build verification.

## Findings

- No actionable P0, P1, or P2 visual differences remain in the phase 1 scope.
- Later phases can add topic-specific illustrations, real save behavior, and additional answer-template variants without changing this foundation.

final result: passed

## Phase 2 — complete cards and real saving

- All seven documented card formats render from source-backed records: Key Idea, Question, Source, Compare, Action, Myth, and Path.
- Each card exposes a real Save action and related-answer route.
- Answer pages expose Save near the article title and in the desktop tools rail.
- Guest, account-setup, loading, connection failure, existing-save, and saved states have explicit UI.
- The save dialog collects collection, optional note, and reading status, and reopens after the supported sign-in return.
- My Knowledge lists saved answers and cards, filters collections, edits metadata, removes records after confirmation, and labels withdrawn public content while retaining its snapshot.
- Desktop inspection confirms equal three-column card rhythm and distinct functional visuals.
- Mobile inspection at 390 × 844 confirms seven cards, seven visible card save controls, a compact answer save control, and no horizontal overflow (`scrollWidth` equals `clientWidth`).
- Keyboard focus, Escape-to-close, labelled dialog controls, and reduced-motion behavior remain available.
- Data checks cover authentication, CSRF, owner isolation, idempotent initial saves, optimistic concurrency, withdrawal state, and deletion.
- ESLint, 235 automated tests, and the Next.js production build pass.

final result: passed

## Phase 3 — Topic Hub and source system

- Four core fitness topic routes now render as knowledge centres with a topic search, Start Here answer, common questions, available Knowledge Cards, a three-answer learning path, all published answers and source relationships. Chinese Wellness keeps its existing dedicated collection home.
- Topic counts and related-source counts are derived from the published claim register; no topic use or source relationship is manually invented in the interface.
- `/sources` is now a searchable Knowledge Source Index with source type, author or organisation, live topic tags, checked-point totals, answer totals and access-check date.
- Source detail pages show bibliographic context, the approved usage basis, topic use, representative source-linked points, related Knowledge Cards and every related answer.
- Source-supported points, traditional context and FitRooted inferences have distinct labels. High-volume records show the first 12 source-linked points with direct support first and retain the full register through related answers.
- Missing or withdrawn source records have an explicit unavailable state.
- Desktop visual checks passed for `/knowledge/fat-loss` and `/sources`.
- Mobile checks at 390 × 844 passed for the Topic Hub, source index and source detail. The source-detail overflow found during QA was fixed; `scrollWidth` now equals `clientWidth` (375 CSS pixels in the browser content viewport).
- Source search was exercised with “NHS” and returned 6 of 19 checked sources.
- ESLint passed, 238 automated tests passed, and the Next.js production build passed.

final result: passed

## Phase 4 — content coverage and personal knowledge depth

- Ten high-use answers now include the complete visual rhythm: Short Answer, Visual Summary, Source Evidence, FitRooted explanation, practical steps, Action Card, full source register, Ask FitRooted and related knowledge.
- Nutrition now has three source-backed cards and Recovery has four; both Topic Hubs render a real Knowledge Card section instead of an empty shell.
- The original seven homepage card formats remain intentionally limited to the homepage. Additional topic cards appear in their Topic Hubs, source details and relevant search results.
- Source cards now open the corresponding Source Detail record directly.
- Search results expose topic, reading time and checked-source count, and show up to three related Knowledge Cards when supported by the matched answers.
- Four curated Knowledge Paths are saveable. The D1 constraint now accepts `path` through migration `0023_saved_knowledge_paths.sql` while retaining existing answer and card saves.
- My Knowledge now separates Saved Answers, Knowledge Cards, Collections and Paths. Collection cards show real item counts; saved paths show opened-answer progress and explicitly avoid calling reading completion.
- Core Answer pages expose a mobile fixed Save / Ask FitRooted bar. The duplicate floating AI launcher is hidden on these compact pages so the controls do not overlap.
- Desktop checks passed for the Nutrition Topic Hub, Balanced Meals answer and enriched search results.
- Mobile verification at 390 × 844 passed for the answer template and fixed action bar with no horizontal overflow.
- The path Save dialog opens from the Topic Hub and retains the existing guest, setup, authenticated, loading and failure states.
- ESLint, 240 automated tests and the Next.js production build pass.

final result: passed
