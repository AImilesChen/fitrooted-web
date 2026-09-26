# Payment launch gate — 26 September 2026

Current state: Stripe **test mode only**. The server rejects `sk_live_` keys and live-mode Stripe objects. The public terms, refund page, pricing, Kit checkout and account billing must continue to describe test checkout until a separate Live implementation is verified. Test orders and subscriptions are not evidence of a real payment.

The Stripe request helper now checks the credential **before** making any network call and refuses to run if `STRIPE_LIVE_ENABLED=true`. The current checkout and webhook handlers remain Test-only. This is a safety interlock, not a Live integration.

## Verified locally

- `npm test`: 351 tests passed, including test-only membership and Kit checkout, ownership, webhook signature/live-event rejection, delivery, refund requests, and copy assertions.
- `npm run lint`: passed.
- `npm run build`: passed.
- The pricing page now waits for a positive test-mode capability response before enabling a paid-plan button. Returning from sign-in requires a fresh click after the test notice is visible.
- The Kit purchase page requires the server to report both checkout readiness and test mode. My Library labels test orders using the server response.

For a manual Stripe Test checkout, use Stripe's example card `4242 4242 4242 4242`, any valid future expiry and any three-digit CVC. Never enter a real card in a test checkout. This is a tester instruction, not an API credential.

These are local checks. They do not prove the current production deployment contains these changes or that a fresh end-to-end Stripe Test checkout still works there.

The Cloudflare/OpenNext packaging step is currently blocked on Windows: `.open-next` is locked and the builder exits with `EPERM` before packaging. Do not deploy the stale generated output. Resolve the file lock or build in a clean isolated checkout, then repeat deployment and production smoke checks.

## Must be completed before Live payments

1. Previously supplied context is recorded: an individual operator in mainland China, English-first site mainly for US/European customers, with a Hong Kong Stripe account and HSBC personal account. Do not ask for this background again. Before Live launch, reconcile Stripe's registered legal identity and selling entity, decide what legally required business/contact address can be published without exposing a residential address unnecessarily, and verify tax/VAT treatment for the actual markets. Replace or complete the public operator information only with verified details; do not invent them.
2. Have qualified advice review jurisdiction-specific terms, taxes, cancellation/withdrawal language and the immediate digital-delivery consent. The current checkbox requests immediate delivery; it does **not** claim the user waives a statutory withdrawal right.
3. The owner reports that `hello@fitrooted.com` is deployed and inbound mail has been tested through the separate mailbox at `mail.aicareertest.work`; do not ask for that setup again. A public read of the mailbox service redirects to Cloudflare Access sign-in, so its outbound capability cannot be inferred without authenticated documentation. Separately, connect FitRooted's real-purchase flow to an outbound durable order/contract confirmation, including the agreed price, product or plan, renewal/cancellation terms and any digital-delivery consent. The current FitRooted checkout code has no order-confirmation sender, and the refund-request forms explicitly send no confirmation email. Verify the existing mailbox service's sending API or SMTP support before selecting another provider; never ask the owner to paste mailbox credentials into chat.
4. Implement Live as a separate payment mode with Live keys, price IDs and webhook secret held in the deployment secret store, not in source control or chat. Keep Test and Live customers, orders, entitlements, refunds and webhook events isolated; do not just replace a Test key.
5. Update public test-mode policy sections and checkout/account wording only as part of the verified Live release. Never display a Live payment claim while the server still returns `payment_test`/`test_mode`.
6. Run a full post-deploy Test checkout for Standard, Plus and each Kit; verify webhooks, entitlement, download, portal cancellation, failure/cancel, refund request and account deletion. Then repeat a controlled Live smoke with a low-value real transaction and confirmed refund before opening purchasing broadly.

Relevant guidance: [UK online selling](https://www.gov.uk/online-and-distance-selling-for-businesses/online-selling), [UK distance selling](https://www.gov.uk/online-and-distance-selling-for-businesses), [Stripe testing](https://docs.stripe.com/testing).
