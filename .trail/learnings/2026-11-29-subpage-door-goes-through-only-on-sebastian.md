---
title: "Subpage door goes through only on the reader's own downward pull; restored scrolls never arm it"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 6, tokens: 38193 }
id: l-ac07e07b
scope: repo
status: active
replaces: l-31c4207b
src: agent
touches:
  - src/components/subpage/door.tsx
---

## Decided
The door arms only on the reader's own downward scroll (vertical wheel, finger moving up, ArrowDown/PageDown/End/Space). The scroll must start while the band is short of the threshold, in the current history epoch (popstate and a persisted pageshow move it on and drop a pending push), and on a door that has a box. Next keeps the left page mounted and hidden, so a door without client rects ignores everything. A scroll restored by Back is not an input, so it can only spring the band back.

## Tried and ruled out
Any input counted as a pull: a trackpad back swipe is a wheel and a mouse back button is a pointerdown. Arming when the band was seen at rest 1.2 s after Back: in dev the page can render at the top later than that, and the restored scroll lands on the band afterwards. That race with render time made Back random (owner, 2026-11-29).

## Watch out
Test with the history log (pushState, replaceState, popstate) and reproduce the race by hand: scroll to 0, wait, jump onto the band, add trailing wheel (scratchpad door/hist.mjs).

In the code: src/components/subpage/door.tsx (historyEpoch, arm, onWheel/onTouchMove/onKey, shown).
