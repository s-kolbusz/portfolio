---
title: "The CV page shows the real document as an A4 sheet at every width, zoomable, with a CV link in the bar"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 30, tokens: 122943 }
id: l-59173aca
scope: repo
status: active
src: agent
touches:
  - src/components/cv/cv-page.tsx
  - src/data/cv/cv-pdf.ts
  - src/components/cv/cv.css
  - src/components/cv/cv-sheet.tsx
  - src/components/ui/site-nav/site-nav.tsx
---

## Decided
On 2026-12-04 the owner moved the CV from the old site into the new one (/<locale>/cv) and asked that it "always be shown as an A4 canvas and zoomable": phones get the whole page scaled down, not reflowed text. Only the surroundings follow the new design; the document itself (the generated CV he sends) must look exactly like the PDF. He also chose a "CV" word in the site bar next to prices and contact as the way recruiters find it.

## Tried and ruled out
The old page reflowed the sheet to full width below 840 px; ruled out by the owner. A stepped CSS fallback zoom alone made the sheet jump on hydration between breakpoints, so an inline script sizes it before first paint.

## Watch out
The generated cv-doc.css narrows its padding under 839 px; the page overrides it (.cv-a4 .cv-doc) so the sheet keeps paper margins. Never edit cv-doc.css or CV_HTML by hand: ~/Projects/.context/cv/sync_portfolio.py regenerates them (it writes to src/app/[locale]/cv/cv-doc.css). At 320 px the bar's three words need tighter tracking to keep a gap before MENU.

In the code: src/components/cv/ (cv-page.tsx, cv-sheet.tsx, cv-fit.ts, cv.css), site-nav.tsx short nav, project-redirects.ts MOVED_HOME.
