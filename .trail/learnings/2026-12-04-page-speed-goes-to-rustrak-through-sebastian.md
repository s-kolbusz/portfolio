---
title: "Page speed goes to Rustrak through our own small sender, not the Sentry SDK, and the home page reports no LCP"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 17, tokens: 186586 }
id: l-f65f9b64
scope: repo
status: active
src: agent
touches:
  - src/components/analytics/analytics.tsx
  - src/components/analytics/error-reports.tsx
  - src/components/analytics/speed-reports.test.ts
  - src/components/analytics/speed-reports.tsx
  - src/lib/rustrak.ts
  - scripts/upload-sourcemaps.mjs
---

## Decided
Owner, 2026-12-04: page speed in Rustrak, but without loading the Sentry SDK on every visit. Rustrak builds Web Vitals from any transaction with op "pageload" and a measurements object, so a hand-built envelope is enough; Next already measures the vitals (useReportWebVitals), so no extra library. About 6 kB gzipped per page. The history before an error (breadcrumbs) is kept by the inline catcher, because the SDK loads only after the first error and would otherwise start recording too late.

## Watch out
On /en headless Chromium reports no largest-contentful-paint entry at all (hero text animates in from opacity 0), so Rustrak's LCP for the home page can stay empty: a property of the page, not of the sender.
A send happens once per document; later in-app navigations are not page loads for Rustrak and are skipped.
To test locally: Chromium with --host-resolver-rules="MAP kolbusz.xyz 127.0.0.1:3100" and navigator.webdriver overridden, otherwise the live-host gate turns everything off.

In the code:
- src/components/analytics/speed-reports.tsx (envelope, sendBeacon to /api/e)
- src/components/analytics/analytics.tsx (q.crumbs, last 30), src/lib/rustrak.ts (addBreadcrumb before captureException)
- Rustrak reads vitals in apps/server/src/digest/processors/transaction.rs (op pageload + span_id) and services/web_vitals.rs
