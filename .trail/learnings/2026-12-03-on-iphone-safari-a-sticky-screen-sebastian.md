---
title: "On iPhone Safari a sticky screen inside a clipping section shakes with the finger; remove the clip, not the pin"
author: Sebastian
date: 2026-12-03
branch: redesign/decyzje
cost: { minutes: 43, tokens: 254433 }
id: l-6b27fcbc
scope: repo
status: active
src: agent
touches:
  - src/components/agents/open-to-run.tsx
  - src/components/agents/agents.css
  - src/components/agents/note-to-brief.tsx
---

## Decided
2026-12-03, owner confirmed on his iPhone: rule 1 of the agents page (the pinned terminal: command line, checks, "done") stopped shaking only after its section's `overflow-x: clip` was turned off on touch screens. Of all pinned screens on the site (6 on the home page, 5 on the agents page) it was the only one with a clipping element between the sticky screen and the page; all the others held still. Safari moves a sticky layer on its scrolling thread but the clip of an ancestor on the main thread, a frame apart, so the held contents moved 1-3 px up and back while the finger moved and stood still when it rested.

## Tried and ruled out
Two days of rounds before this: viewport-height independent ranges (root ScrollTimeline in px), moving every per-frame change of the scene to paint-only CSS animations, removing scripts writing styles on scroll. None stopped the shake; none of it reproduces in Playwright WebKit on a Mac, so measurements there all said "still".

## Watch out
When one pinned scene shakes on iPhone and others don't, first diff its ancestors against a pin that works (position, overflow, transform, will-change, animation on every ancestor up to body) before touching motion code. A sticky element must have no ancestor with overflow other than visible, nor a transform/animated transform, between it and the page. The page wrapper main.sp already clips the sides, so a section-level clip adds nothing visible. Rule 5's document (.ag-split__doc) still sits under a clipping plate and a transformed half: same risk.

In the code: website/src/components/agents/agents.css, `.ag-r1 { overflow-x: clip }` with a `@media (pointer: coarse)` override to visible.
