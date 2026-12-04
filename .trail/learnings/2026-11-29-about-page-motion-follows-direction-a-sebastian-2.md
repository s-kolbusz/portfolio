---
title: "About page motion follows direction A: the fence photo flies out of its heading pill, opens edge to edge under the heading, then lands under the Home Assistant…"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 1, tokens: 1785 }
id: l-7d4e76fc
scope: repo
status: active
replaces: l-2705ff9e
src: agent
touches:
  - src/components/about/about.css
  - src/components/about/about-page.tsx
---

## Decided
On 2026-11-29 the owner picked Fable's direction A ("Pigułka to dowód") for About ("Kim jestem"). Text never enters; objects move. The fence is built first, exactly as board A frames 2 to 4 show: the photo leaves the pill (an empty capsule stays), opens edge to edge right under the heading, then lands in its own place under the Home Assistant screen. Scrolling up runs the same path back. On phones the whole house photo lands right under the heading, above the text.

## Tried and ruled out
- A full-width band left under the heading for good, with the fence strip removed from under the screen: the owner called it a different thing from the board and a hole appeared next to the drone photo. Follow the board's frames literally and name any deviation before building.
- On phones, flying to the photo's spot below the text slid it over the paragraphs for a long stretch.

## Watch out
- At the full-width moment the photo covers the start of the text below it for a short scroll; the board drew the text below the band.
- Each remaining part needs its own opening (layers, window, doors), or the page repeats one move.

In the code: src/components/about/pill-opens.tsx (PillOpens): one WAAPI animation on a document ScrollTimeline, keyframe offsets from scroll positions (START 0.62, LAND 0.56 of the screen height), re-measured on resize, fonts, and 2.6 s after load. src/components/about/about.css: .ab-path[data-ab-armed], .ab-fence--front/--whole, phones .ab-merge {display: contents} with the whole photo at order -1. Crops in src/components/about/about-page.tsx FENCE_CROP_WIDE / FENCE_CROP_WHOLE.
