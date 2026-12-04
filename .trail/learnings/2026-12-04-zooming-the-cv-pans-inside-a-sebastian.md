---
title: "Zooming the CV pans inside a window of the fitted sheet's height, and the sheet lies on a darker beige desk"
author: Sebastian
date: 2026-12-04
branch: fix/cv-zoom-and-edge
cost: { minutes: 4, tokens: 37624 }
id: l-3dd27ad4
scope: repo
status: active
src: agent
touches:
  - e2e/site.spec.ts
  - "src/app/legacy/[locale]/opengraph-image.tsx"
  - src/components/cv/cv-fit.ts
  - src/components/cv/cv-page.tsx
  - src/components/cv/cv-sheet.tsx
  - src/components/cv/cv.css
  - e2e/visual-regression.spec.ts-snapshots/cv-en-chromium.png
  - e2e/accessibility.spec.ts
  - e2e/visual-regression.spec.ts
  - public/llms.txt
---

## Decided
On 2026-12-04 the owner said zooming the CV made the page longer, so a reader had to scroll a long way through the enlarged sheet before reaching the contact. The stage now keeps the fitted A4 height at every zoom and a zoomed sheet pans in both directions inside it, like a page in a PDF viewer. He also said the sheet blended into the page: the title screen and the sheet now sit on a darker beige, while the contact stays on the paper.

## Tried and ruled out
Letting the stage grow with the zoom (only sideways panning): rejected by the owner because of the long scroll it creates.

## Watch out
The stage's height is set twice, by the first-paint script and by the component, from the same A4 height constant; change both through the shared module. Overflow is hidden at fit and auto only when zoomed, or a 1 px rounding shows scrollbars.

In the code: src/components/cv/cv-fit.ts (A4_HEIGHT, FIT_SCRIPT), cv-sheet.tsx (stage height, two-axis centering), cv.css (.cv-desk #ece6da, .cv-sheet[data-zoomed] .cv-stage).
