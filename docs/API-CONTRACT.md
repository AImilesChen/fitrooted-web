# Frontend integration boundary

Source of truth: PRD v2.0 sections 8–9. This release does not implement authentication, billing, storage, AI generation or analytics delivery.

All responses include `request_id`; failures include `code`, `message`, `retryable`. Responses use `Cache-Control: no-store`.

| Endpoint | Current behavior | Required integration |
|---|---|---|
| GET /api/search?q= | 200 empty reviewed collection; >120 characters gives 400 | Query only published, reviewed public records |
| GET /api/auth/session | 200 unauthenticated | Verified server session, never trust client user_id |
| POST /api/auth/login | 503 | Verified email provider, rate limits, safe redirect |
| Protected PRD endpoints | 401, no writes | Authentication, CSRF, ownership and input checks before service calls |
| POST /api/payments/webhook | 503 | Stripe signature verification, idempotency, event ordering |
| POST /api/feedback | 503 | Verified support delivery, rate limiting, privacy policy |
| Unknown API route | 404 | No permissive catch-all success |

`/app`, `/account` and `/admin` known routes redirect on the server to `/login`. There is no local-storage authorization or simulated payment success. The `/preview/app` route is an explicitly labelled, disabled workspace layout for design review; it contains no actual user records. Remove or access-protect preview routes before launch.

Before connecting writes: implement server ownership checks, authenticated CSRF protection, schema validation, redacted logs, rate limiting and idempotency. AI needs allowance reservation/commit/refund, source validation, interruptions and recovery. Downloads need verified entitlement and short-lived R2 URLs. No database or bucket identifiers have been invented or provisioned.

Analytics contract for later integration: `page_view`, `guide_view`, `ai_plan_view`, `checkout_start`, `purchase_verified`. Never send conversation text, health data, email, identifiers in URLs, or search text. There is currently no analytics SDK, cookie banner pretending to grant consent, or outbound event delivery. Enable only with the actual provider and consent/privacy implementation, then capture a real event receipt.
