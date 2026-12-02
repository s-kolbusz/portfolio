---
title: "The bar's PRICES jump lands on the finished price list, and Lenis no longer handles anchor clicks itself"
author: Sebastian
date: 2026-12-02
branch: redesign/decyzje
cost: { minutes: 24, tokens: 142216 }
id: l-1a1c71bd
scope: repo
status: active
src: agent
touches:
  - src/components/layout/smooth-scroller.tsx
  - src/components/ui/smooth-scroller.tsx
  - src/components/ui/site-nav/stops.ts
---

## Decided
On 2026-12-02 the owner reported that clicking CENNIK (PRICES) sometimes showed an empty first card with grey tiles and sometimes stopped in piczura.com. The jump now lands where a full scroll leaves the prices: both cards written, tiles grown, the sheet lifted off stronypodhale.pl (2.9 screens past the section's top; the lift ends at 2.84, the stage stays pinned till 3.9).

## Tried and ruled out
Scroll brakes (data-scroll-heavy) were suspected and are not involved: they only change the wheel multiplier, never a programmatic scrollTo.

## Watch out
Lenis's `anchors: true` takes every same-page #hash click and ignores preventDefault. The nav's own handler jumped (immediately, under the menu water), then Lenis glided back to the anchor's top, the start of the prices section, which is piczura's last frame. It showed up whenever the water flood was skipped (no WebGL, or the fallback path). `defaultPrevented` cannot be used to skip such clicks, because next/link prevents every click. Links whose handler scrolls itself sit inside a `data-scroll-own` container instead.
If the close's timings (S in how-i-work-end.tsx, the 284svh–384svh lift range in its CSS) change, move the prices `land` with them.

In the code: src/components/ui/smooth-scroller.tsx (anchors: false plus its own click listener), src/components/ui/site-nav/stops.ts (prices land 2.9), data-scroll-own on .site-bar__short and .ruler in site-nav.tsx.
