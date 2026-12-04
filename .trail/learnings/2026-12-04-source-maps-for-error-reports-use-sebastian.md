---
title: "Source maps for error reports use the bundler's own debug IDs and the classic sentry-cli 2, never version 4"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 10, tokens: 133624 }
id: l-b5a09774
scope: repo
status: active
src: agent
touches:
  - docs/error-reports.md
  - next.config.ts
  - package.json
  - pnpm-lock.yaml
  - scripts/release.mjs
  - scripts/upload-sourcemaps.mjs
  - src/lib/rustrak.ts
---

## Decided
Error reports carry the commit as their release, and browser source maps go to Rustrak at build time, then are deleted so visitors never get them. Matching is by debug ID: Next 16 Turbopack writes them itself (turbopack.debugIds), and the Sentry SDK 11 reads globalThis._debugIds, so no inject step rewrites the shipped files.

## Tried and ruled out
@sentry/cli 4 was installed first: it is a different program (`sentry`, not `sentry-cli`) that auto-injects into the bundles and is not what Rustrak documents. Pinned to ^2.
`--no-rewrite` was added on the false belief it protects the shipped files; in sentry-cli 2 it only changes the uploaded copies of the maps, so it was dropped.

## Watch out
Vite/Astro emit no debug IDs: on those sites add `sentry-cli sourcemaps inject <dir>` before the upload. Without SENTRY_AUTH_TOKEN the build passes and only deletes maps; with it, a failed upload stops the build on purpose.

In the code:
- scripts/release.mjs (portfolio@<VERCEL_GIT_COMMIT_SHA | git HEAD>), scripts/upload-sourcemaps.mjs, next.config.ts (productionBrowserSourceMaps, turbopack.debugIds, env.RELEASE)
- recipe for other sites: docs/error-reports.md
