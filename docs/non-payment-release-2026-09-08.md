# Non-payment feature release — 2026-09-08

## Live functionality and navigation
Knowledge, Start Here, Digital Shop, Chinese Wellness, AI Assistant, AI Plans and My space are explicit top navigation entries. My space exposes dashboard, plans, activity log, weekly review, purchased library, membership and account settings. Server-authorized owner menus also expose editorial/source, feedback and order administration.

23 published answers include 3 auxiliary Chinese wellness articles, with 52 evidence records. Search, free starting suggestions, practical steps and internal source locations remain public. Google onboarding was personally confirmed by the owner. The production manual plan → linked activity → weekly reflection journey passed; synthetic entries were removed. No real-account AI trial was spent for this verification.

AI activation is included in this release. DeepSeek answers, context follow-ups, record previews and weekly reflections share 5 lifetime free tasks; failed requests do not spend tasks. Record previews and plan proposals need explicit confirmation. Standard is USD12.99/150 tasks monthly; Plus USD24.99/400, both daily30. Payment activation is intentionally deferred.

Digital Shop contains one real USD9 original 16-page PDF and a 6-page public sample. PDFs are separate purchases, not included in AI subscriptions. Private download/entitlement/order/refund code and local tests exist; no completed Stripe transaction or production paid download is claimed.

## Validation and limits
135 local tests passed. a24c4c7 GitHub build/deploy runs 34218841358 / 34218841278 passed; 82 pages, 90 internal links and 3 images passed production audit. The activation commit must pass the same workflow and public /api/capabilities must show AI true and payments false.

Historical full AI run 34207366325: 77/82 live cases plus 8/8 source fixtures and 4/4 injected faults. Subsequent selected run 34209816776 passed45/47, including30/30 scope cases and5/5 memory cases. Run34211281115 resolved the equipment answer; run34218945524 passed both exact and incomplete record cases. Reports retain failures and mark selected runs explicitly: this is not a claim of98/98 in one final run. Assistant review checked synthetic outputs; no independent professional review is claimed. Unverifiable responses remain rejected without a task charge.

## Next: Stripe sandbox
Configure two subscription prices and the separate PDF price, then test successful/failed/cancelled checkout, webhook idempotency,150/400 allowances, owned downloads and refund revocation. Keep live charges closed until this completes. Mid-cycle tier changes/proration are not implemented; do not enable that option in a billing portal. Book/PPT cards and physical products remain explicitly deferred.

## Deployment receipt
Release9ef149cd5b520222867bcdfffaf8b030435a5d61: build34219507778 and deploy34219507757 both success. Production HTTPS capabilities confirmed google=true, ai=true, payments=false.
