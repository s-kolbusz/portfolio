---
title: The privacy policy does not describe how to switch statistics off
author: Sebastian
date: 2026-12-04
branch: feat/telemetry-check
cost: { minutes: 30, tokens: 76893 }
id: l-1801ed44
scope: repo
status: active
src: agent
touches:
  - scripts/telemetry-check.mjs
  - src/components/analytics/error-reports.tsx
  - src/data/privacy-en.ts
  - src/data/privacy-pl.ts
  - src/data/privacy.test.ts
  - src/components/privacy/privacy-page.tsx
  - src/components/privacy/privacy.css
  - "src/app/[locale]/privacy/page.tsx"
  - "src/app/[locale]/sitemap/route.test.ts"
  - src/components/sections/contact.css
---

## Decided
On 2026-12-04 the owner said the privacy policy must not tell visitors about the statistics opt-out switch: what the site collects is needed for it to work, and an ordinary visitor does not need to know about the switch. The switch itself stays in the code for the owner's own devices. The general GDPR right to object stays in the "Your rights" part.

## Watch out
The policy's claims are tied to the code and to Rybbit's dashboard settings: change the tracker, the error or speed senders, a cookie or browser storage, or Rybbit's tracking options (button clicks, copy, errors, web vitals), and the policy text changes in the same commit. Retention (statistics 24 months, reports 90 days) waits on the owner's confirmation and must match the Rybbit and Rustrak settings.

In the code: src/data/privacy-en.ts and privacy-pl.ts (written by agy from the facts list, each language from scratch), src/data/privacy.test.ts fails if "analityka" appears in either language.
