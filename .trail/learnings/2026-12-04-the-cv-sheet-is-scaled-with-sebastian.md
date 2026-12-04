---
title: "The CV sheet is scaled with a transform, never with CSS zoom, because Safari on iPad zoomed the box but not the type"
author: Sebastian
date: 2026-12-04
branch: fix/cv-scale-transform
cost: { minutes: 3, tokens: 29071 }
id: l-e729c77d
scope: repo
status: active
src: agent
touches:
  - e2e/visual-regression.spec.ts-snapshots/cv-en-chromium.png
  - src/components/cv/cv.css
---

## Decided
On 2026-12-04 the owner's iPad recording showed the zoomed CV sheet growing while its text stayed small: the text reflowed into wider lines and the sheet was left mostly empty below it ("as if zooming made the A4 sheet itself longer"). The sheet is now scaled with transform: scale() on a box that takes the scaled size, so the sheet and its type change size as one picture in every engine.

## Tried and ruled out
CSS zoom on the sheet's wrapper: fine in Chromium and in Playwright's desktop WebKit (they scale box and type alike), wrong on a real iPad's Safari. A first guess that the white came from scrolling into the zoomed stage or slow painting was wrong; the owner corrected it.

## Watch out
Playwright WebKit on a Mac does not reproduce this; only a real iPad did. The e2e zoom test now checks that the text ends at the same share of the sheet's height at every zoom, which catches a box-versus-type mismatch in any engine that has it.

In the code: src/components/cv/cv.css (.cv-paper with --cv-s, width/height calc, .cv-a4 transform), cv-fit.ts FIT_SCRIPT sets --cv-s, cv-sheet.tsx style --cv-s.
