---
title: "The new site's menu renders only in the browser, so the server HTML needs its own links to the subpages"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 37, tokens: 217243 }
id: l-ccfc6c97
scope: repo
status: active
src: agent
touches:
  - e2e/site.spec.ts
  - public/llms.txt
  - "src/app/[locale]/layout.tsx"
  - "src/app/legacy/[locale]/layout.tsx"
  - src/app/sitemap.xml/route.ts
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
  - src/lib/page-metadata.test.ts
  - src/lib/page-metadata.ts
  - src/lib/site.ts
---

## Decided
On 2026-12-04, before the root swap, the served HTML of /en and /pl had no link to /about or /agents: the site bar's menu and the doors appear only after hydration, so crawlers knew the subpages only from the sitemap. The hidden "Site navigation" in the root layout now lists home, every SUBPAGES entry (localized title + tail) and the CV on /legacy; an e2e test checks the server HTML of both locales.
Pages of the old site at /legacy share its existing 1200x630 picture, not /og-image, which has no route.

## Watch out
- A new subpage gets its crawlable link only if it is added to SUBPAGES.
- Home meta descriptions are capped by trimDescription at 160 characters; longer copy is cut with an ellipsis in the served tag, so write it under ~155.

In the code: src/app/[locale]/layout.tsx (sr-only nav), src/data/subpages.ts, e2e/site.spec.ts (server HTML test), src/lib/page-metadata.ts (LEGACY_SOCIAL_IMAGE).
