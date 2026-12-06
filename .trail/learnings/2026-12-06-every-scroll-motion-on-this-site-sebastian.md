---
title: "Every scroll motion on this site is bound to the scroll both ways, never triggered and timed; it must still hold on iOS Safari"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 13, tokens: 90339 }
id: l-14316c2b
scope: repo
status: active
replaces: l-f2cefdc4
src: agent
touches:
  - src/components/aspect/aspect-motion.tsx
---

## Decided
On 2026-12-06 the owner ruled that scroll animations follow the scroll: each one advances as the page goes down and goes back as it goes up. None plays by itself once triggered. The aspect page's reveals were rebuilt that way. Every motion is a WAAPI animation on the page's ScrollTimeline with px ranges, as the walk at the top does (checked on his iPad). Without ScrollTimeline, `sync()` sets `currentTime` from `scrollY`. Code typing is computed from `scrollY`. The Zakofy text and cards start at the photo flight's landing scroll (`#zakofy[data-land-at]`).

On iOS, what visibly shakes is an element placed against the screen, or moved relative to the page by a scroll amount (parallax on touch). A local move inside an element that flows with the page (a line rising in its window, a clip opening) only lags in progress. Depth on touch comes from sticky layers. Parallax runs only with a fine pointer. A motion the owner approved on his iPad is never rebuilt because of a rule.

## Tried and ruled out
- Triggered, time-based reveals (IntersectionObserver starts a timed transition): rejected by the owner.
- Turning the approved scrubbed photo flight into a timed flight: it broke, and it was restored.

## Watch out
- Measuring page positions: setting a sticky element to `position: relative` still shifts it by its `top`. Clear `top` and `bottom` too, or the content of a tall stuck sheet is measured up to a screen too high on any rebuild.
- A re-split of text lines must force a rebuild (`built = []`). Otherwise the animations stay on detached nodes.
- Animate a pseudo-element only through a real element (Chrome does not scroll-animate pseudos). The timeline axis is a span.

In the code: src/components/aspect/aspect-motion.tsx (build plan, play, sync, typers), origin-flight.tsx (dataset.landAt), aspect.css (motion shapes only).
