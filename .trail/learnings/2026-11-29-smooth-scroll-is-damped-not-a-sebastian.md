---
title: "Smooth scroll is damped, not a fixed-length curve, and going through a subpage door opens the next page's ground out of its glimpse"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 3, tokens: 42941 }
id: l-ebe2a3a1
scope: repo
status: active
src: agent
touches:
  - src/components/ui/smooth-scroller.tsx
  - src/components/subpage/door.tsx
  - src/components/subpage/subpage.css
  - src/components/about/about.css
---

## Decided
Lenis runs on lerp (0.075) for the wheel, not duration + easing. Programmatic scrolls that name a duration (menu, door, ready2order) still use the expo easing kept in the options. Going through the door at the end of a subpage no longer cuts: a fixed veil in the glimpse's own background opens from the glimpse's rectangle to the full screen (clip-path, 0.62 s), and the next page is pushed under it at 0.56 s. The glimpse must therefore look like the next page's first screen; the About page's glimpse is dark because the agents page opens dark.

## Tried and ruled out
duration 1.2 + expo easing for the wheel: Lenis restarts the curve on every wheel event, and expo-out starts at full speed, so continuous trackpad or wheel scrolling changed speed in steps. Sebastian asked for it to be "more smooth" (2026-11-29).
The old door: scroll 0.4 s to the end, then router.push: a hard cut from a paper glimpse to a dark page.

## Watch out
With lerp set, a scrollTo with a duration but no easing would fall back to lerp; the easing stays in the constructor options for that reason. Lenis is stopped while the veil opens and started again (scrolled to 0 at once) when the door unmounts. A new subpage's peek must take the next page's opening ground, or the veil opens in the wrong colour.

In the code: src/components/ui/smooth-scroller.tsx (lerp, easing), src/components/subpage/door.tsx (goThrough, veil cleanup, prefetch), src/components/subpage/subpage.css (.sp-door__veil), src/components/about/about.css (.ab-peek dark).
