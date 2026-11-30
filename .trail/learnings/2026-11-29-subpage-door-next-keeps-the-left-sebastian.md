---
title: "Subpage door: Next keeps the left page mounted and hidden, so the door arms per history epoch and only while on screen"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 9, tokens: 69993 }
id: l-31c4207b
scope: repo
status: active
replaces: l-6e1af061
src: agent
touches:
  - src/components/subpage/door.tsx
---

## Decided
Back sometimes added an entry and sometimes acted like a replace (owner, 2026-11-29). The cause, found with a history log: Next 16 keeps the page you left mounted but hidden, and its door kept its scroll listener. On the next page it read that page's scroll as "band at rest" and armed itself. Back then restored the scroll on the stretched band, and the armed door went through again, 230 ms after popstate. Now popstate and a persisted pageshow move a module-level history epoch, and they also drop a pending push and the veil. The door arms only in the current epoch, only while it has a box (getClientRects), and only after the restored scroll has settled (1.2 s). "Gone through" is also stored per epoch.
The flown-in title gets data-arrived before any style read. CSS keeps its words' rise off for as long as the title stands. Dropping only the page-wide flag restarted the rise on the next scroll.

## Tried and ruled out
"Pulled by hand" from wheel, touch, key and pointer input: a trackpad back swipe is a wheel and a mouse back button is a pointerdown, so leftover input counted as a pull. Guessing from screenshots instead of logging pushState, replaceState and popstate.

## Watch out
Test history with an init script that logs pushState, replaceState and popstate (scratchpad door/hist.mjs pattern). Test motion with Playwright screenshots in a loop.

In the code: src/components/subpage/door.tsx (historyEpoch, armedIn, shown, left, DoorArrival), subpage.css (h1[data-arrived]).
