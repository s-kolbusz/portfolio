---
title: "About page on phones: the page is held in nested sticky layers while a step plays, and each photo flies from its heading like on wider screens"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 6, tokens: 50788 }
id: l-8df78267
scope: repo
status: active
replaces: l-c4685393
src: agent
touches:
  - src/components/about/stop.tsx
---

## Decided
On 2026-12-01 the owner asked for phones to tell the story through the scroll like wider screens. A step that would wait on the screen registers a hold, and the whole page above the ending stands still in sticky layers nested inside one another. Hold i is layer i+1, its top is minus its place on the page, and the room in the layer around it is the hold's length. The outermost layer is never held. The printer photo and the cars readout stand right under their headings on phones, so they fly out of the heading's capsule on the screen. Home's dashboard opens out of a bare capsule, and the drone photo spans the column under the fence paragraph.

## Tried and ruled out
- Blank margins before waiting steps: the order was right, but whole screens showed one line. Rejected outright.
- Moving the page down with a translate animation on the scroll timeline: smooth in Chrome, but it trembled and stuttered on the owner's iPhone at every hold, because there the scroll runs apart from the animation.
- A capsule waiting in an empty place inside the text: "cut off from the scroll".

## Watch out
- A sticky box only travels within its parent. Put the room in the layer around it, never in the box itself, or the hold takes its length from the wrong place.
- Holds of a lower part always come after every hold of the parts above, and an upper part never counts them. Otherwise two parts lengthen each other's holds without end.
- The calm before a heading is plain scrolling. A hold starts no earlier than the step it waits for starts moving.

In the code: src/components/about/stop.tsx (holdsFor, wait, playHolds, HoldLayers, shifted, pageY), about-page.tsx (HoldLayers around the page above SubpageEnd), print-opens.tsx and part-story.tsx (phone order), about.css (phone flex order for the printer and cars parts).
