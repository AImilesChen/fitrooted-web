# Movement learning release — 14 September 2026

## Implemented
- Remove the food-only secondary navigation from the wellness overview; preserve its four destinations and existing reading/action paths.
- Replace the movement article collection with a tutorial catalogue and account-backed continue-learning area.
- Baduanjin: preparation, four paired teaching sessions covering movements 1–8, and a shorter whole-sequence demonstration (6 units).
- Tai chi: all four English-subtitle demonstration excerpts linked from the Hong Kong Department of Health. Explicitly supplementary revision, not a complete beginner course.
- Course and unit URLs, original English observation notes, a study-process diagram, previous/next links, optional click-to-load YouTube privacy-enhanced players.
- D1 course bookmarks, current unit and reviewed-unit list. These never automatically create physical-practice records.
- Dated learning/practice appointments and self-reported completion, reversible cancellation, account isolation, optimistic revisions, idempotent record creation, 500-session cap.
- My plan displays course records separately from the original activity log. Existing plans remain available.
- Server-selected lesson notes reach AI generation and independent review, with an internal lesson citation. Existing quota/consent system retained.
- Allowlisted login return paths, data export, cascading account deletion, privacy/cookie disclosures.

## Resource provenance
BHQA official gallery: https://healthqigong.org.uk/ytv/ (public-welfare teaching sessions 5–8 May 2020, warm-up, six-minute demonstration). Videos are published by Deyin Taijiquan Institute.

Hong Kong Department of Health: https://www.elderly.gov.hk/tc_chi/education_and_media_resources/videos_tai_chi_chuan.html (four demonstration excerpts, publisher labels confirm English subtitles).

All ten video IDs returned HTTP 200 and an embed iframe from YouTube oEmbed on 14 September 2026. This verifies public metadata and embed endpoints, not actual playback in every region. No source video/frame is downloaded, copied, paywalled or sold.

## Verification before deployment
- ESLint passed.
- Full regression: 164 passed before the additional AI pipeline test; that new test and all 24 focused AI/course tests passed afterward.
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
