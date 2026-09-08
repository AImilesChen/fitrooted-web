# Stripe sandbox configuration — 2026-09-08

Verified account: acct_1UDNAmLdjgCiuwdl, FitRooted sandbox, HK. Only test credentials were read. Imported STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PDF_WEBHOOK_SECRET and the three price IDs into fitrooted-web Cloudflare secrets; DOWNLOAD_SIGNING_SECRET generated only if absent. Credentials were not printed or committed.

- Standard USD12.99/month: price_1UDNjTLdjgCiuwdloy8Se90C
- Plus USD24.99/month: price_1UDNjTLdjgCiuwdlkoozQgtl
- PDF USD9 once: price_1UDNjULdjgCiuwdlgaALU3JV

Two existing sandbox endpoints have correct URLs and selected event sets, using2026-08-26.dahlia. API retrieval remains pinned to2025-08-27.basil. A synthetic sandbox customer was used for paid subscription creation/cancellation and a separate900-cent payment/refund. Subscribed customer.subscription.created/deleted, invoice.paid and charge.refunded events all showed pending_webhooks=0, with both endpoints enabled. This verifies notification acceptance for these real sandbox events, not full member entitlement or hosted checkout compatibility. No member was mapped to this synthetic customer and no real funds moved.

Checkout switches remain disabled. Still required: hosted checkout success/failure/cancel, actual member150/400 entitlements, PDF download/refund revocation, and repeated/late event handling against sandbox. Full commercial activation remains deferred. Smoke checks now distinguish unconfigured503 from configured authentication401 and invalid-signature400; both must reject unauthenticated/unsigned operations.
