---
title: "On the agents page the path stands still while the caret writes it, and untyped letters keep their room so rows never jump"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 16, tokens: 87848 }
id: l-56023ee8
scope: repo
status: active
src: agent
touches:
  - package.json
  - pnpm-lock.yaml
  - src/components/about/about-page.tsx
  - src/components/about/about.css
  - src/components/about/home-story.tsx
  - src/components/about/part-story.tsx
  - src/components/about/pill-opens.tsx
  - src/components/about/print-opens.tsx
  - src/components/about/stop.tsx
  - src/components/subpage/door.tsx
---

## Decided
2026-12-01, rule 2 ("Kolejność") on "Jak pracuję z agentami": the owner saw that on a fast scroll the section's foot came up while the caret was still writing rows above it, and the page jumped. Now the path's stage is pinned (sticky) from the moment "Gotowe" lands on its first row. The scroll asks for steps (one stride each); the caret types at its own pace; each Enter pushes the written rows up one, so the caret's line stays put, like a terminal. The stage lets go only after "Gotowe" is green: a wheel that runs ahead stops at a wall until then. Touch is never held. Owner's verdict on the result is still pending.

## Tried and ruled out
- Hiding untyped letters with the `hidden` attribute and overriding it with `display: inline !important`: the base styles hide [hidden] with !important inside a cascade layer, and layered !important beats unlayered !important, so the override never applies.

## Watch out
- Untyped letters must keep their width and height. With display:none the empty rows collapsed to their padding, so rows grew while being typed and everything under them moved. That was the jumping.
- Measure row tops with the stage `position: static`: while it is stuck, its offset skews every top.
- Brakes must go through setWheelFactor. Writing wheelMultiplier = 1 directly left the page faster than WHEEL_BASE after the brake let go. note-to-brief.tsx still writes it directly.

In the code: ok-to-path.tsx (pTrack/stage, stride, pinStart, wallY, list translateY in paint, `data-off` on path letters, wheel/touch listeners), agents-page.tsx (.ag-path__track > .ag-path__stage > ol), agents.css (.ag-path__l[data-off] visibility hidden, ol[data-b] transition).
