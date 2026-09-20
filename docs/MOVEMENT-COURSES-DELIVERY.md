# Movement learning release — updated 19 September 2026

## Implemented
- Remove the food-only secondary navigation from the wellness overview; preserve its four destinations and existing reading/action paths.
- Replace the movement article collection with a tutorial catalogue and account-backed continue-learning area.
- Baduanjin: preparation, four paired teaching sessions covering movements 1–8, and a shorter whole-sequence demonstration (6 units).
- Tai chi: all four demonstration excerpts linked from the Hong Kong Department of Health. Explicitly supplementary revision, not a complete beginner course. Per-video language and subtitle tracks remain unverified.
- Structured source, practice, course, lesson and eight-movement registers with publication states and an availability gate. See `docs/MOVEMENT-CONTENT-AUDIT.md`.
- Course and unit URLs, original English observation notes, a study-process diagram, previous/next links, optional click-to-load YouTube privacy-enhanced players.
- D1 course bookmarks, current unit and reviewed-unit list. These never automatically create physical-practice records.
- Dated learning/practice appointments and self-reported completion, reversible cancellation, account isolation, optimistic revisions, idempotent record creation, 500-session cap.
- My plan displays course records separately from the original activity log. Existing plans remain available.
- Server-selected lesson notes reach AI generation and independent review, with an internal lesson citation. Existing quota/consent system retained.
- Allowlisted login return paths, data export, cascading account deletion, privacy/cookie disclosures.

## P0 learning centre batch
- Movement Hub now separates Qigong and Tai Chi, offers three starting routes and promotes a valid saved lesson when one exists.
- Qigong Basics explains the category, traditional-language boundary, relationship with tai chi and the limits of video and AI learning.
- Qigong Hub presents the six Baduanjin units as a learning path and provides an index to eight independently addressable movement pages.
- Each movement page retains its paired source lesson, official Chinese name/order, FitRooted pinyin/translation labelling, evidence boundary, source disclosure and previous/next navigation. No unverified timestamp or runtime was added.
- Continue Learning uses only account-owned course progress and sessions. It labels the manually selected record as “Saved lesson”, counts movements only from reviewed units and counts only completed physical-practice sessions.

## Resource provenance
BHQA official gallery: https://healthqigong.org.uk/ytv/ (public-welfare teaching sessions 5–8 May 2020, warm-up, six-minute demonstration). Videos are published by Deyin Taijiquan Institute.

Hong Kong Department of Health: https://www.elderly.gov.hk/english/education_and_media_resources/videos_tai_chi_chuan.html (four supplementary demonstration excerpts).

All ten video IDs returned HTTP 200 and an embed iframe from YouTube oEmbed on 14 September 2026. This verifies public metadata and embed endpoints, not actual playback in every region. No source video/frame is downloaded, copied, paywalled or sold.

## Verification before deployment
- ESLint passed.
- Full regression: 195 tests passed after the P0 learning-centre and quality batches, including movement-route publication gates, continue-learning count rules, and signed-in record integration.
- Next.js production build, ESLint and a clean OpenNext Cloudflare build passed on 20 September 2026. The stale Windows `workerd` lock was cleared before rebuilding `.open-next`.
- CW-11: at a 320 px viewport the page and four direction cards had no horizontal or internal text overflow; keyboard focus produced a visible 3 px outline. Responsive cards use content-safe minimum heights instead of a fixed mobile aspect ratio.
- CW-12: the hero image file was temporarily made unavailable and the page was hard-refreshed. Two image instances changed to the neutral fallback while the H1, description, four direction labels and tutorial link remained available. The original asset was restored after the check.
- The signed-in integration path now verifies session loading, current-lesson save, completed-practice save, account reload, Chinese Wellness continue return and anonymous rejection. The deployment workflow repeats this against the live Worker with a short-lived synthetic account and removes all test rows in a `finally` cleanup.
- Browser: catalogue → course → paired unit works; previous/next links and video-loading control inspected. A global header CSS collision was found visually and fixed.
- 390 px mobile layout: no horizontal overflow; corrected player help-text contrast.
- SQLite-backed API tests verify ownership, authentication/origin/CSRF, stale revision rejection, idempotency, validation and deletion cascade.

## Explicit limits / pending acceptance
- Browser video content has not played in the current environment; player frame remained blank despite successful oEmbed metadata. Do not describe playback as verified.
- Actual movement-position diagrams, timestamped sub-movement jumps, full-video transcripts and reviewed English Baduanjin subtitles are not delivered. The diagram is explicitly a study process, not anatomical instruction.
- No claim that videos have been reviewed end-to-end by FitRooted or that a professional approved the study prompts.
- Live D1 save/reload, real AI response and deployment verification must be recorded in the workspace release record after deployment. Do not treat passing unit tests as live-account evidence.

## Deployment
Existing GitHub pipeline: lint/test/Cloudflare build → additive migration 0017 → Worker deployment → deployed build identity → HTTP routes and full frontend audit. Migration adds two owned tables and does not rewrite existing user records.
