---
title: On the aspect page the first screen stands and the ink grows out of its photo; measure a sticky sheet from inside it
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 8, tokens: 85569 }
id: l-bd932957
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/frame-walk.tsx
---

## Decided
2026-12-05, owner: the photo's move from the first screen was good, but the background and text around it were boring. So the first screen stands (sticky, pinned once its bottom meets the screen's bottom, so a tall phone layout is read first). The walk's stage lies over its last screen. A hard-edged ink box grows out of the photo and covers the title and facts. The caption (now over the photo) becomes the stage's readout, because one real element changing in place reads as one story. Two elements crossfaded would not.

## Watch out
- offsetTop of a sticky element reports its stuck position, so a page-top sum through it is wrong mid-scroll. Measure the photo and caption inside the sheet (offsets up to the sheet), then add the sheet's pinned top.
- The stage covers the first screen's last screen. Its ink and readout stay at opacity 0 until the script has measured them, otherwise the first screen loads dark. It also needs pointer-events: none, otherwise the first screen's links can't be clicked.
- Put the readout's start over the photo, not under it. Under it, the growing photo (a higher layer) covers the readout on the way.

In the code: frame-walk.tsx within(), INTRO/GAP; aspect.css .apx-head > .sp-open, .apx-walk margin-top -100svh, .apx-walk__dark marker for DarkBar.
