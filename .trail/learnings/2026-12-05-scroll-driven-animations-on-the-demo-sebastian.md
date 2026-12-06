---
title: "Scroll-driven animations on the demo editor's own elements are driven by hand, not by a scroll timeline"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 13, tokens: 90729 }
id: l-5a674911
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/origin-flight.tsx
  - src/components/aspect/frame-walk.tsx
  - src/components/aspect/photo.ts
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
---

## Decided
On the aspect page, anything animated inside the demo editor (the plugin's preview tiles) is a paused animation whose currentTime is set from scroll, not a ScrollTimeline animation. The flyer that copies the tile hands over by hand too, in the same frame, so there is never a frame with both or neither.

## Tried and ruled out
A ScrollTimeline animation (source documentElement, px rangeStart/rangeEnd) on the "Homepage hero" preview tile: in Chrome it came up "finished" with currentTime frozen at one value whatever the scroll, even on a fresh animation made in the console, and on the tile's parent as well. The same animation on an element outside the demo tracked fine. The cause was not found.

## Watch out
The flight's path is planned in screen terms and sampled. A single eased transform in page terms let the page carry the copy up under the bar (ease-in-out) or threw it below the screen on phones (ease-out).

In the code: src/components/aspect/origin-flight.tsx, play(..., own=false); FLIGHT_SAMPLES.
