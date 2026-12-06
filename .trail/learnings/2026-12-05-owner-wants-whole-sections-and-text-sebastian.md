---
title: "Owner wants whole sections and text to move below the demo, parallax included; sticky ancestors must be let go when measuring"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 6, tokens: 41491 }
id: l-3b2c5eb8
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-motion.tsx
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/origin-flight.tsx
---

## Decided
The owner (2026-12-05) asked that not only photos but whole sections and text carry the eye below the demo, and that parallax be used for depth rather than avoided. The first pass is: Zakofy stands (sticky) once read to its end while the dark decisions section slides over it; headings rise line by line out of a hard-edged window; screenshots and code lag the page slightly. Section stands use sticky because the browser does it in step with the scroll (no iPad frame lag); parallax shifts stay small because script-driven motion trails native scroll on iPad by about a frame.

## Watch out
A stuck sticky element reports its current, stuck position as offsetTop (and in rects), so any page position measured through it is wrong while it stands. Let sticky ancestors go (inline position relative, or top '') for the reading and set them back before paint. This applies to the Zakofy section and to its own sticky text column on desktop.

In the code: src/components/aspect/aspect-motion.tsx (data-sheet, data-lines, data-depth); origin-flight.tsx hostTop.
