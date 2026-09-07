# Search and analytics integration — 2026-09-07

- GSC `sc-domain:fitrooted.com`: ownership verified through a root TXT record.
- Bing `https://fitrooted.com/`: DNS CNAME verification completed; site dashboard accessible, reports processing.
- Keep both verification records. No sitemap, URL submission or IndexNow submission has been performed. Existing noindex remains.
- Cloudflare Web Analytics: already receives basic traffic measurements independently of optional GA consent.
- GA4: `G-309EZ6PF8R`, web stream `15732082497`, FitRooted Web. Reporting timezone China, currency USD. Enhanced measurement disabled. Separate from existing sites.
- Clarity: not enabled. Health-industry additional terms require the owner's explicit confirmation. No Clarity SDK or project ID is included.

## GA collection boundary

Google scripts are not loaded until explicit consent. Only the exact production hostname and five fixed public paths qualify: `/`, `/pricing`, `/about`, `/guides`, `/guides/fat-loss-strength-starter`. Requests with queries or fragments are excluded. Knowledge, search, answers, AI, account, billing, login, admin, preview and unknown paths do not qualify.

Send one page_view per qualifying document with a fixed title, canonical path and blank referrer. No email, user ID, chat text, input data or purchase event is fabricated. Google advertising storage, user-data and personalization consent stay denied; Google signals and ad personalization are disabled in the tag configuration.

The first-party consent choice and analytics cookies have a maximum configured age of 180 days. Privacy choices is accessible on every page. Withdrawal disables GA, clears first-party GA cookies and reloads the document; another tab's withdrawal also triggers a reload. When analytics is loaded, internal navigation uses a new document so vendor code cannot survive into excluded pages. Storage-disabled browsers fall back to a choice for the current document.

Tests cover default refusal, one pageview, sensitive routes, query/fragment rejection, stale consent and revocation. Dashboard receipt must be verified separately after deploying; unit tests do not prove receipt.

## Sources

## Plausible integration — 2026-09-07

User supplied and authorized `https://plausible.shipsolo.io/js/script.js`, data-domain `fitrooted.com`. The fetched script identifies version 33 and posts pageview/engagement events to that host's `/api/event`. It sends page URL and document referrer; no custom properties or form tracking are configured here. This is the user's specified host, not an assumed plausible.io cloud account.

It shares the existing production-host/public-path/explicit-consent boundary with GA. Consent storage is now v2 so old GA-only acceptance does not silently authorize this additional provider. Declining loads neither script. Withdrawal reloads the document; the standard vendor script does not expose a teardown API. Existing internal-link full-document navigation keeps scripts out of excluded routes. Analytics is not enabled on localhost, workers.dev, login, AI, knowledge, search, account or admin pages, or URLs with queries/fragments. Code tests cannot prove dashboard receipt, and automated browsers may be excluded by the vendor.

This isolated release starts from the last deployed frontend and includes only analytics changes. Unreleased member services are not part of it.

- https://developers.google.com/tag-platform/security/guides/consent
- https://developers.google.com/tag-platform/security/concepts/consent-mode
- https://developers.cloudflare.com/workers/wrangler/configuration/

GA consent is an implementation control, not a complete legal approval. Full operator/privacy/retention documentation remains a commercial-release gate.
