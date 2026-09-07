# Starting point + member integration — 2026-09-07

## Scope and truthfulness

This release merges the previously local member implementation with published knowledge commit 71fd002. Public scope: /start choice-only wizard, matched original suggestions, six source-linked answers including staying-consistent, article-context assistant dialog. The existing white/green/lime direction is retained. Book-card products and commercial PDF promotion are deferred; the existing free workbook sample is not a paid deliverable.

Server implementation includes Google sign-in, D1 sessions, trial reservations, history, saved answers, confirmed activity organisers, account deletion/export, DeepSeek retrieval, Stripe TEST billing, and separate paid-period usage. These are not declared remotely verified merely because local tests pass.

AUTH_ENABLED, PRIVACY_READY, AI_ENABLED and STRIPE_TEST_ENABLED remain unset/false until their respective real integration checks pass. No payment, simulated AI or fake login is enabled. The assistant reports actual service capabilities. Reading and the wizard need no account.

## Editorial scope

Six published answers, not the proposed eventual twelve. The new habit explanation cites BJ Fogg's public author pages, not a claimed reading of the full Chinese book. HHS supports only the separately attributed gradual-activity point. No original book, card, image or worksheet is uploaded to the model. AI retrieval is explicitly allowed for these original short FitRooted explanations; public publication and AI retrieval remain separate node flags.

Original evidence: https://www.behaviormodel.org/home ; https://tinyhabits.com/design/ ; https://tinyhabits.com/good-spot/ ; https://tinyhabits.com/rewire/ . No independent fitness-professional or clinical review is claimed.

## Billing and usage

Verified accounts receive five total free completed tasks, without card or automatic renewal. Repeated login does not reset usage. Trial tasks and 150-per-billing-period subscription tasks are counted separately; UTC daily cap 30 and one pending task remain enforced. Failed requests release reservations. Replaying a request never consumes another task. Deleted answer responses cannot be replayed.

Stripe endpoints currently reject live-mode secrets and events. Test checkout requires server-selected monthly USD price, working auth/AI flags and the matching Stripe configuration. Webhook verification uses raw body HMAC, timestamp tolerance, idempotent events and a current subscription fetch. Browser success redirects do not grant entitlement. Test configuration is not authorization to charge real customers.

Account deletion is blocked while a nonterminal subscription or unexpired checkout exists, to avoid leaving a recurring payment detached from the account. Saved actions are explicit snapshots of owned accepted conversations; they expire with the original 90-day conversation retention. Deleting a conversation deletes its saved snapshot. Provider backups have separate retention and must be reflected in the final privacy notice.

## Configuration still required

1. D1: Wrangler whoami on this turn still lacked d1:write; d1 list failed with Authentication error 10000. User requested help and received exact API Token steps. Pending user save of a D1 Edit token to the specified private local file. Never print or commit the token.
2. Google: existing GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET names confirmed. Real callback and login not yet tested. Callback must match https://fitrooted.com/api/auth/callback/google .
3. DeepSeek: no DEEPSEEK_API_KEY in the last secret-name listing; requested safe platform configuration. Official model docs confirm deepseek-v4-flash. All local generation tests use fixtures, not a real provider answer.
4. Privacy: actual operator details and final provider/retention disclosures are still incomplete; current policy page is a draft. PRIVACY_READY must not be set just to bypass this gate. General fields reduce collection but do not prevent users voluntarily entering sensitive text.
5. Stripe: configure test secret, verified matching price, webhook and portal settings only after AI works. Live billing requires a separately completed launch check and implementation change; current handler intentionally cannot accept live credentials.

D1 migrations: 0001_members, 0002_subscriptions, 0003_saved_actions, 0004_usage_period. Bind DB to the actual created database and persist its real ID in deployment configuration. No placeholder ID is a working binding.

## Validation

- 53 local unit/API/SQLite tests passed, including source withdrawal, article follow-ups, idempotency, account isolation, period rollover, trial/paid separation, daily cap, webhook signatures, stale events, snapshot deletion and blocked operations.
- ESLint, Next/TypeScript and OpenNext Workers build passed during implementation; final rebuild required after last visual copy adjustment.
- HTTP checks passed for 56 routes; page/link audit passed for 57 pages and 59 internal links on local production build.
- Browser completed the actual six-step consistency path. The observed first-answer demonstration mismatch was corrected and covered by a regression test. Mobile first screen was inspected at 390px and explanatory copy/padding shortened.
- Real remote login, live DeepSeek, remote migrations and Stripe test checkout/webhook flow remain pending; do not mark these done based on mocks.

## Next turn

Use this merged branch as the development source. Check for the user's D1/DeepSeek/Stripe replies, then complete remote integration before opening account/AI/billing gates. Keep free reading/start functional while these are pending. Do not restore the old unmerged member branch over main. Expand remaining problem coverage through actual source research, not generic model-written filler.
