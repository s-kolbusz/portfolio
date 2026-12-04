---
title: "Lighthouse CI only measures indexable pages, and the default share image path has been a 404"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 5, tokens: 45606 }
id: l-028507ae
scope: repo
status: active
src: agent
touches:
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
  - lighthouserc.json
  - e2e/accessibility.spec.ts
  - e2e/calculator.spec.ts
  - e2e/metadata-jsonld.spec.ts
  - e2e/project-navigation.spec.ts
  - e2e/site.spec.ts
  - e2e/visual-regression.spec.ts
  - "src/app/legacy/[locale]/design/layout.test.tsx"
---

## Decided
Lighthouse CI asserts an SEO score of 1.0, so it may only list pages that are indexed. Pages of the old site under /legacy are noindex and score about 69 on SEO by design; listing them, or an address that redirects to them, makes the job fail for no real reason.

## Watch out
- The default share image path (SITE_SOCIAL_IMAGE_PATH = '/og-image') has no route: next-intl redirects it to /en/og-image, which is a 404, also on production as of 2026-12-04. Every page without its own image shares no picture. The only ready file, public/images/og-image.png (1200x630), shows the old site's design, so the redesign needs a new image before pointing the path at a file.
- On the redesign, Lighthouse LCP is almost all render delay: the largest element is text or a control revealed by the motion (hero tilt button ~9.6 s, first-screen lines on /about and /agents). Image and lazy-loading fixes will not move LCP; only a change to those reveals would, and that is the owner's call.

In the code: lighthouserc.json (collect.url), src/lib/site.ts (SITE_SOCIAL_IMAGE_PATH), src/lib/page-metadata.ts (DEFAULT_SOCIAL_IMAGE).
