# Release gate

Do not enable public indexing, purchases or personal-data collection until these have evidence:

- Approved public English text, operator identity/contact, effective policies and refund/withdrawal flows.
- Actual reviewed PDF and source records with edition, locations, rights and reviewer status.
- Selected authentication, model, mail and storage providers; processing locations and retention reflected in policy.
- Stripe test-mode evidence for payment, webhook, entitlement, cancellation and failure; verified live price/currency before enabling sales.
- AI allowance, source-grounding, privacy and permission acceptance tests from PRD.
- GitHub repository URL and local authenticated credentials. No secrets in source.
- Cloudflare account selected after local login, deployment preview checked on Workers runtime, domain/DNS approved separately.
- Actual analytics/consent implementation and a verified receipt for pageview/core events, or an explicitly approved equivalent.
- Mobile screenshots, console/network checks, links, canonical/schema/robots/sitemap after publishing the exact reviewed commit.

Cloudflare configuration follows https://opennext.js.org/cloudflare/get-started . The installed adapter's npm peer contract was checked before selecting Next.js 16.3.4 and OpenNext 1.20.6. Windows support is qualified by the adapter: https://opennext.js.org/cloudflare#cloudflare . The supplied Linux CI verifies the bundle without publishing.
