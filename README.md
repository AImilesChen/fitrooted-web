# FitRooted frontend

Next.js App Router + OpenNext Cloudflare Workers, migrated from the approved v2 UI source. All pages use the white / forest-green / lime system, local fonts and supplied training images.

## Run locally

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4175. The explicitly disabled workspace review is at `/preview/app`. Normal account URLs require authentication and redirect to the not-yet-open sign-in page.

## Validate

```sh
npm run lint
npm test
npm run build
npm run cf:build
```

After a Workers build, `npm run cf:preview` starts the Workers runtime. Publishing has not been authorized or performed. Later, after release review: authenticate locally using `npx wrangler login`, verify the account and project name in `wrangler.jsonc`, then deploy the exact reviewed commit with `npm run cf:deploy`. Do not send tokens in chat or commit `.env` / `.dev.vars` files.

The verified local Workers command is `npx wrangler dev --local --ip 127.0.0.1 --port 4176`. Stop this process before rebuilding on Windows: it can lock `.open-next` files. If a dependency installation is interrupted, run `npm ci` to replace incomplete binary packages before building.

## Release state

This is a pre-launch frontend. There is no live authentication, AI, payment, PDF entitlement, support intake, analytics delivery or data persistence. Proposed prices are shown as planned; checkout is unavailable. No fake confirmation controls were migrated from the design prototype.

Public marketing and editorial layouts are server rendered with real URLs. The supplied answer specimens remain explicitly labelled review drafts. All routes are noindex, robots disallows crawling, and sitemap is empty until content and legal review is complete. Indexing must be enabled through a deliberate release change, not merely setting an environment variable.

The original full English legal draft and PRD remain in the parent project. Policy pages here are marked drafts and cannot substitute for the verified legal text. Asset provenance is in `docs/assets`; font licenses are shipped locally.

Read `docs/API-CONTRACT.md` and `docs/HANDOFF.md` before backend integration or publishing.
