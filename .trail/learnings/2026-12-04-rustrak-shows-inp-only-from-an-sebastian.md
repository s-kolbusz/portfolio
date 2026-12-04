---
title: "Rustrak shows INP only from an interaction span, never from the page load's measurements"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 6, tokens: 30538 }
id: l-bef832fa
scope: repo
status: active
src: agent
touches:
  - src/components/analytics/speed-reports.test.ts
  - src/components/analytics/speed-reports.tsx
  - src/components/analytics/analytics.tsx
---

## Tried and ruled out
Sending INP as `measurements.inp` on the pageload transaction: Rustrak accepts it but the Web Vitals page shows INP empty (owner checked, 2026-12-04). Like Sentry, its pageload profiles never score INP.

## Decided
The slowest interaction goes as a second item (`{"type":"span"}`) in the same envelope: op `ui.interaction.click` or `ui.interaction.press`, description = the element, `measurements.inp`, and `data.transaction` = the page path (required, or the span is dropped from vitals).

In the code:
- src/components/analytics/speed-reports.tsx, `interaction()` and the span item in `envelope()`
- Rustrak: apps/server/src/digest/processors/span.rs `vitals()`, services/web_vitals.rs `reports_vitals`
