---
title: The energy pill opens into the Home Assistant screen while the fence heads home; on phones it opens in its own place
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 1, tokens: 2161 }
id: l-7b7e7e5c
scope: repo
status: active
src: agent
---

## Decided
On 2026-11-30 the second Home pill (energy) opens into the Home Assistant screen. One proof is open at a time, so on wide screens the screen leaves its capsule when the fence starts its way back home and is home before the fence lands under it; the app tiles then grow around it and gather in. On phones (owner's yes) the screen does not fly over the text: it stands in its place as the same capsule and opens when it reaches the middle of the screen.

## Tried and ruled out
- Opening the screen after the fence has landed: by then the screen's place is at the top edge of the view on 1440 and the heading pill is off screen.

## Watch out
- The screen has its own CSS drift (translate, ab-screen keyframes); the flight's start subtracts the drift at that scroll, or it starts off the pill.
- The tiles are children of the screen, so its clip-path must let go (negative inset) once it is home, or the tiles are cut at its edges.

In the code: src/components/about/screen-opens.tsx (ScreenOpens; CROP of energy-pill.webp in energy-dashboard.webp: 120,584,368,104; HOME 0.45; PHONE_AT 0.58). src/components/about/pill-opens.tsx publishes data-ab-fence and the ab-fence event.
