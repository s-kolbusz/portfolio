---
title: "Rustrak lives at rustrak.limneidos.com since 2026-12-04, and the old kolbusz.xyz name answers 404"
author: Sebastian
date: 2026-12-04
branch: fix/rustrak-host
cost: { minutes: 51, tokens: 292518 }
id: l-3d8e42f6
scope: repo
status: active
src: agent
touches:
  - docs/error-reports.md
  - scripts/upload-sourcemaps.mjs
  - src/lib/rustrak.ts
  - worker/analytics-proxy.ts
  - worker/wrangler.jsonc
  - src/components/analytics/analytics.tsx
  - src/components/analytics/error-reports.tsx
  - src/components/analytics/speed-reports.tsx
  - scripts/release.mjs
---

## Decided
On 2026-12-04 the owner moved Rustrak to rustrak.limneidos.com, next to the Rybbit host (analytics.limneidos.com). Every site points its Worker, DSN and source-map upload there.

## Watch out
- The old name rustrak.kolbusz.xyz answers 404 from Traefik, so a site still using it loses every error and page-speed report without any error on the page.
- Merging a change to the Worker deploys nothing: run `npx -y wrangler@4 deploy -c worker/wrangler.jsonc` (wrangler is not a project dependency).
- To check that the live Worker reaches Rustrak without storing anything, POST an empty body to /api/e: Rustrak answers 400 "Empty envelope headers". A 404 means a wrong upstream host.
- If Vercel has SENTRY_URL set, it overrides the default in the upload script and must match.

In the code:
- worker/analytics-proxy.ts `RUSTRAK`, src/lib/rustrak.ts `RUSTRAK_DSN`, scripts/upload-sourcemaps.mjs `SENTRY_URL` default
- curl -s -X POST --data '' https://kolbusz.xyz/api/e
