---
title: "The subpage door's stretch runs on the page's scroll timeline, not on React state"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 4, tokens: 48946 }
id: l-8d3bc8c6
scope: repo
status: active
src: agent
touches:
  - src/components/subpage/door.tsx
  - src/components/subpage/subpage.css
---

## Decided
On 2026-12-01 the owner said the door at the end of the subpages stuttered on the iPhone. The door had set React state on every scroll frame, re-rendered, and widened two bands with `width` (a layout each frame). Now each moving part is one WAAPI animation on a page ScrollTimeline, from the door at rest to the band pulled all the way, using only transform and opacity: the seam (scaleX), the title (scale), the line (opacity, gone at 1/1.6 of the pull), the glimpse (translate and rotate) and the pull bar (scaleX). React keeps only a "past half" flag (the tail colour and the label). Where there is no scroll timeline, the frame sets --pull and the same CSS transforms read it.

## Watch out
- The seam and the bar fill are real elements (.sp-door__seam, .sp-door__pull i). Chrome does not play scroll-timeline animations on pseudo-elements.
- The animations play again when the page's length changes (a ResizeObserver on the body), because their offsets are shares of the page.

In the code: src/components/subpage/door.tsx (play, along), src/components/subpage/subpage.css (.sp-door__seam, .sp-door__pull i, .sp-door__peek transform).
