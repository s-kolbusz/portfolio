---
title: "About page scroll animations share one page timeline, and nothing measures again in the middle of a scroll"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 22, tokens: 140279 }
id: l-0f662306
scope: repo
status: active
src: agent
touches:
  - src/components/ui/site-nav/site-nav.css
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/about/stop.tsx
---

## Decided
On 2026-12-01 the owner said the About page stuttered and jumped on his iPhone, worst at the holds. Every step animation had its own ScrollTimeline (294 of them for 333 animations). They now share one page timeline, and with the CPU slowed 4x the share of slow frames fell from 44% to 2–5%.

## Tried and ruled out
- Letting the stop announce a change on every resize: the site bar changes size as the page scrolls, so every part measured again mid-scroll and caught photos mid-flight.
- Counting a lower part's holds in an upper part's steps: the heading calm of one part and the last step of the part above lengthened each other's holds without end, and the page grew as it scrolled.

## Watch out
- The stop announces itself only when its value really changes. On touch screens, a resize that only changes the height (the browser bar) waits until scrolling stops.
- A failed typecheck in the same session came from another session's agents-page file, not from this work.

In the code: src/components/about/stop.tsx (pageTimeline, onResize, Stop's `said`, holdsFor real/before). Check with a headless mobile run: the scroll height must not change while scrolling.
