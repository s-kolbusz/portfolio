---
title: "Lenis 1.3 reads wheel speed from virtualScroll.options, so the agents opening brakes the wheel there until its prompt is typed"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 6, tokens: 38193 }
id: l-ba48e796
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents-page.tsx
  - src/components/ui/smooth-scroller.tsx
  - src/components/subpage/door.tsx
---

## Decided
The agents page's first screen brakes the wheel (factor 0.18) until the finite CSS animations of ".ag-band--me .ag-type" have finished, with 2.9 s as the fallback, then eases back over 0.6 s (ScrollBrake). Before this, a quick scroll hid "ja › sprawdzam" before it had shown (owner, 2026-11-29: scrolling should be heavier while an animation still has to finish).

## Watch out
In Lenis 1.3 the wheel multiplier lives in lenis.virtualScroll.options, copied at construction. Setting lenis.options.wheelMultiplier does nothing, so smooth-scroller's data-scroll-heavy (the home hero's brake) has never braked. It was left alone because the home page was out of scope.

In the code: src/components/subpage/scroll-brake.tsx, src/components/agents/agents-page.tsx (ScrollBrake in the opening), src/components/ui/smooth-scroller.tsx (HEAVY_SCROLL_SELECTOR, the broken path).
