---
title: "On the aspect page one photo runs from the first screen to the editor, so Zakofy sits after the demo"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 18, tokens: 80122 }
id: l-beeabfae
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/frame-walk.tsx
  - src/components/aspect/jump-link.tsx
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
---

## Decided
2026-12-05, owner: the page has to guide attention from the first scroll. The first screen's photo carries into the frame walk, and the walk carries it onto the live editor's photo. To keep that one unbroken thread, the Zakofy origin section moved from under the first screen to between the demo and the decisions. The fact that the plugin came from a real client project stays visible on the first screen: a fact "Powstał przy / Origin: Zakofy ↓" that jumps down to it. SEO doesn't care about the order.

## Watch out
- Several scroll-driven animations write the lift's transform: the way in, then the landing. Give the way in fill 'backwards' and the landing fill 'forwards'. With fill 'both', the animation created later holds its first keyframe across the whole page and wipes out the other one.
- In the no-ScrollTimeline fallback, set currentTime without clamping, so fill decides what shows before and after each range.
- A plain #anchor past the demo lands about 300px short on the iPhone, because the demo mounts its editor during the jump and the page grows. The link follows the section for 1.5 s with a ResizeObserver.

In the code: frame-walk.tsx (open/demo selectors, place(), intro + walk sampled as one keyframe set), jump-link.tsx, aspect-page.tsx (section order, origin_fact).
