# Stripe sandbox checkout verification — 2026-09-08

Update after owner feedback: both sandbox purchase switches are reopened for continued user testing. Keep them enabled until the user requests a change. The closure described below records the earlier test cleanup, not the current availability. Live payments remain disabled; the site shows explicit sandbox notices.

Environment: fitrooted.com, FitRooted sandbox account. Hosted Checkout was temporarily enabled for this verification; both purchase switches are restored to false in this change. No live keys, real cards or real money were used. Owner account's five free AI tasks were not consumed.

## Actual website / Stripe sandbox results

- Standard US$12.99 monthly: created from Membership and completed using Stripe's 4242 test Visa in hosted Checkout. Original payment revealed two defects: obsolete return-page placeholder and entitlement checking the removed Invoice.paid field. Both fixed and deployed. A subsequent genuine subscription update confirmed 150 available tasks in the website.
- Cancellation at period end: performed through the official sandbox API; website retained 150 tasks and showed renewal cancelled, access through 8 October. Website's Manage subscription button successfully opened Stripe's portal with the same cancellation date and paid invoice. Portal cancellation submission itself was not separately clicked.
- Independent PDF US$9: initiated from the product page with test delivery consent. Official decline card 4000000000000002 produced a decline; the same website order remained pending with no download button. Retrying with 4242 completed the same order and returned to a paid entry in My library.
- Actual PDF download: browser downloaded `fitrooted-fat-loss-strength-starter-v1.pdf` (28,071 bytes). SHA-256 `3c1ff7bed208a85bd9f118d477b1ee088c801a2e4e182b1065575b0ce9549c9e`, identical to the server's complete 16-page catalog asset. Download persisted in the local Downloads folder. This is the full file, not the six-page public sample.
- PDF refund: official sandbox API returned succeeded for US$9; My library changed to refunded and disabled new downloads. Already saved files cannot be recalled.
- Standard cleanup: full sandbox refund and cancellation succeeded; website reverted to no active subscription and five free tasks.
- Switching to Plus exposed a completed legacy checkout lock. Added authoritative completed-session reconciliation, restricted to the same customer and checkout expiry, and a regression test that an open checkout remains blocked. Deployed successfully.
- Plus US$24.99 monthly: completed actual hosted Checkout from Membership after the fix. The new return page displayed “Your test membership is ready” and 400 tasks per subscription period.
- Five original sandbox events were manually replayed with their original IDs and valid endpoint signatures: subscription update, subscription Checkout completion, both refunds and PDF Checkout completion. Both endpoints returned 200. Original events had zero pending webhook deliveries. These are deliberate duplicate replays, not new Stripe purchases.

## Regression evidence

136 unit tests plus lint passed for the initial payment fixes; an additional completed-legacy-checkout regression passed (13 payment tests total). CI runs 34228298731 / 34228298748 and 34231116351 / 34231112081 successfully built, deployed and checked routes for the fixes. Automated tests separately cover tampered signatures, live-event rejection, ownership, wrong prices, duplicate notifications, stale events and refund invalidation of existing signed links. These fixture tests must not be described as all browser-tested production paths.

## Fixes

1. Use status from the freshly retrieved Stripe invoice instead of removed `invoice.paid`. Source: https://docs.stripe.com/changelog/basil/2025-03-31/add-support-for-multiple-partial-payments-on-invoices
2. Replace the obsolete checkout-return placeholder with an account-based status check and retry/navigation controls. Arrival at this URL alone never grants access.
3. Release only the matching completed checkout lock, including recovery for orders completed before the fix.

## Remaining scope

This verifies sandbox integration, not live merchant activation or readiness to charge real customers. Live keys remain unsupported by these routes. Future billing-cycle renewals, bank authentication challenges, all payment methods, tax handling, customer-email delivery, disputes, and every portal action were not fully exercised in the browser. PDF editorial review status and sales terms remain separate launch decisions.
