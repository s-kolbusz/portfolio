---
title: "Back after a subpage door is correct in Chrome even with its real back command; the owner's random Back was seen in Ardia"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 12, tokens: 1296782 }
id: l-8bdcf03a
scope: repo
status: active
replaces: l-10b69bc6
src: agent
touches:
  - ".github/workflows/indexnow.yml"
  - README.md
  - lighthouserc.json
  - package.json
  - playwright.config.ts
  - src/lib/indexnow.test.ts
  - src/components/subpage/door.tsx
---

## Decided
The Navigation API "bounce" (detect Back jumping over the door page, traverse back onto it) was removed. Tested with Chrome's own back command (an unpacked extension calling chrome.tabs.goBack, which goes through the same code as the Back button), Back from the agents page lands on "Kim jestem" with or without the bounce, opened directly or by a click. So the skip it guarded against did not happen, and the bounce risked sending the reader back to the page they were on. The owner tests in Ardia (com.ardia.browser 0.2.46, Chromium with its own UI). Its Back went home, to the same page, or acted as if history was gone (2026-11-30).

## Watch out
Before changing door or history code again, reproduce in the browser the owner uses. Chrome's history-manipulation intervention is real, but scroll-only doors did not trigger it here. Test real Back with Chrome for Testing, --load-extension and chrome.tabs.goBack from the extension's service worker (scratchpad door/realback.mjs). CDP goBack and history.back() bypass the browser's Back logic.

In the code: src/components/subpage/door.tsx (no navigation listener; the history-epoch arming stays).
