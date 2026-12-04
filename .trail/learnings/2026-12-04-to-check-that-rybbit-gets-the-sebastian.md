---
title: "To check that Rybbit gets the real visitor address through the proxy, send a visit with a normal browser user agent and look for a Polish city"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 26, tokens: 34070 }
id: l-7c473439
scope: repo
status: active
src: agent
touches:
  - eslint.config.ts
  - package.json
  - pnpm-lock.yaml
  - "src/app/[locale]/layout.tsx"
  - "src/app/legacy/[locale]/layout.tsx"
  - src/components/analytics/analytics.tsx
  - src/components/analytics/error-reports.tsx
  - src/lib/rustrak.ts
  - vercel.json
---

## Decided
On 2026-12-04 the live Worker proxy was verified with one scripted visit to kolbusz.xyz whose Rybbit script and pageview went through /api/s/*. The owner accepted the result: one session, Poland, Warsaw.

## Tried and ruled out
- A visit from headless Chromium with its default user agent ("HeadlessChrome"): Rybbit drops it as a bot, so it proves nothing either way. Of two test visits only the one with a normal Chrome user agent appeared.
- Reading /track's answer: it says {"success":true} whether or not the visit is later counted, so the dashboard is the only proof.

## Watch out
- Warsaw for a visitor in Kraków on Orange Polska is expected: the GeoLite database puts Orange's ranges in Warsaw. A Cloudflare address would show a city outside Poland (usually in the US) and be counted as a bot.
- Block the page's own direct Rybbit tag during such a test, or the visit counts twice.

In the code:
- Test visit: Playwright Chromium, init script hiding navigator.webdriver, userAgent set to a desktop Chrome string, route https://analytics.limneidos.com/** aborted, then append a script with src /api/s/script.js and data-site-id d0993c88b819, URL tagged ?utm_source=proxy-test-2
