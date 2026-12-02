---
title: "Jumping to the prices from a subpage lands on the finished price list too, after Lenis re-measures the home page"
author: Sebastian
date: 2026-12-02
branch: redesign/decyzje
cost: { minutes: 22, tokens: 52162 }
id: l-ba468b1d
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents-page.tsx
  - src/components/agents/agents.css
  - src/components/agents/sessions-log.tsx
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/ui/site-nav/stops.ts
  - src/components/ui/smooth-scroller.tsx
---

## Decided
On 2026-12-02 the owner found that CENNIK clicked on a subpage (e.g. the agents page) still landed in piczura.com. On a subpage the bar link is a plain link to /#prices, and the router scrolls to the section's top. Arriving on the home page with the hash of a stop that has a landing point now moves on to that point, the same as a jump from the bar. A typed or shared /#prices address lands there too.

## Tried and ruled out
Running only the arrival scroll made it worse: the page stopped 5 to 13 screens above the prices. Right after a client-side page change, Lenis still holds the subpage's height and clamps the target to that shorter page. It also holds a stale scroll position from before the router's scroll.

## Watch out
Call lenis.resize() before any programmatic Lenis jump that can follow a page change. Lenis's own ResizeObserver catches up a beat too late.

In the code: site-nav.tsx: scrollTo (now a useCallback) calls lenis.resize() before lenis.scrollTo(..., { immediate, force, offset }); an effect on [isHome, scrollTo] reads location.hash and runs scrollTo two animation frames after arrival, only for STOPS with `land`.
