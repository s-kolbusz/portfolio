---
title: "A decision scene shows what the bug did on a page, not an abstract measurement"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 7, tokens: 160627 }
id: l-b6bd3302
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-motion.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/decision-scenes.tsx
---

## Tried and ruled out
The first 0.2.0 scene showed the crop and a ruler while focalX counted 30 to 12.5. The owner called it "trochę bez sensu": you could not see what the wrong number had broken.

## Decided
The scene ends on a narrow "page" card that places the crop by focalX. With 0.1.0's 30 the fisherman is cut off at the card's edge, and as the number counts to 12.5 the photo slides him back. The count and the photo move in lockstep, both linear over the same window.

## Watch out
A focal point puts the subject at that share of the box, not in the centre. At 12.5 he sits near the card's left edge. Do not promise "centred" or fake the number.

In the code: decision-scenes.tsx FocalScene; aspect-motion.tsx focal branch (crop translateX -21.375% * f, count window 0.55-0.85); aspect.css .apx-focal__* geometry in units of the square's side.
