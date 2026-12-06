---
title: "Text motion on a page is all or nothing: animating headings and leaving paragraphs still reads as half done"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 5, tokens: 35514 }
id: l-6b853ea1
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-motion.tsx
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
---

## Decided
When text in a section moves, all of it moves: headings, paragraphs, captions, labels and links. Each line rises from its own place on the page, so a column reads top down.

## Tried and ruled out
On 2026-12-05 only the headings below the demo rose line by line, as a deliberately small first round. The owner called it out at once: some text animating next to text with no effect at all looks like a mistake, not a choice.

In the code: src/components/aspect/aspect-motion.tsx (data-reveal on the sections; TEXT selector).
