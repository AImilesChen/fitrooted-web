# Public search publication — 2026-09-24

This release replaces the site-wide `noindex` header and blanket `robots.txt` block with a selective policy. A page is eligible only when its complete content is available to an anonymous visitor and it has a canonical public route.

The sitemap includes the homepage, Knowledge topic and Chinese Wellness hubs, current recipe pages, all 24 solar-term pages, movement lessons, About and Methodology, and Knowledge answers whose effective access policy is `public` and whose content is publication-ready. It is generated from the same guest-facing access projection as page metadata, so a withdrawn source or a changed access policy removes an answer from both.

Private account and API paths are blocked from crawling. Search results, authentication, AI, previews, sources, historic recipe variants, incomplete member answers, digital Kit sales and the Stripe Test pricing flow retain `noindex`. They are not in the sitemap. The existing checkout remains in Stripe Test; SEO publication does not alter payment configuration.

`robots.txt` advertises `https://fitrooted.com/sitemap.xml`. The sitemap uses canonical URLs and records a `lastmod` only for articles with a known publication date. An entry is a discovery hint, not an indexing guarantee. The Google Search Console domain property was previously verified by DNS; submit the sitemap there and monitor the Pages report after deployment. Do not remove the DNS verification record.

Check the live response for representative included and excluded URLs, especially the absence of a site-wide `X-Robots-Tag: noindex`. The SEO policy unit test, HTTP smoke test, frontend audit, Next build and Cloudflare build are the release checks.
