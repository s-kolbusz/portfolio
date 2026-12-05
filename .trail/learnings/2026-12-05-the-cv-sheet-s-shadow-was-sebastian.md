---
title: "The CV sheet's shadow was cut because the stage's set height swallowed its padding; the shadow now sits on the unscaled box"
author: Sebastian
date: 2026-12-05
branch: fix/cv-shadow-scrollbars
cost: { minutes: 5, tokens: 36411 }
id: l-c58f46c3
scope: repo
status: active
src: agent
touches:
  - src/components/cv/cv.css
---

## Decided
On 2026-12-05 the owner saw the sheet's shadow cut off and the scrollbars of the zoom stage looking odd. The stage now holds the page margin as padding on every side, its height is the fitted sheet's height plus that padding, the shadow sits on the box that takes the scaled size (so it does not grow with the zoom), and the stage shows no scrollbars. A mouse pans a zoomed sheet by dragging it; touch, trackpad and keys pan natively.

## Tried and ruled out
More padding alone: the stage is border-box, so a height set from the sheet's size swallowed the padding and the sheet overflowed the stage's bottom by its padding, which clipped the shadow at every zoom.

## Watch out
The stage's height is calc(var(--cv-h) + its top and bottom padding); --cv-h is set by the first-paint script and the component. If the padding changes, change the calc with it. Without script --cv-h is unset, the calc is invalid and the height falls back to auto, which is intended.

In the code: src/components/cv/cv.css (.cv-stage padding, height calc, scrollbar-width none, .cv-paper box-shadow), cv-fit.ts (sheetRoom, FIT_SCRIPT --cv-h), cv-sheet.tsx (pointer drag).
