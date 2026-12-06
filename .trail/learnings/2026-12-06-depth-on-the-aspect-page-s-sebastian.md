---
title: "Depth on the aspect page's decisions comes from sticky layers, not scroll-linked parallax"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 8, tokens: 39379 }
id: l-70217271
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/origin-flight.tsx
---

## Decided
The owner asked for parallax-like depth in the three decisions, but it had to be iOS-safe. The depth comes from sticky layers that the browser carries with the page. Each row's version number is huge and faint, and it is sticky inside an absolute layer that covers the row. On screens 900px and wider, both columns are sticky at 30vh, so the shorter one holds while the taller one scrolls past. Nothing is moved from the scroll in JS, so nothing can lag the page.

## Watch out
- The number's layer must use `overflow: clip`, not `hidden`. `hidden` turns the layer into a scroll container, and then sticky stops working inside it.
- A sticky grid item is held within the whole grid container, not its own grid area. The column-height difference is only ~100-140px on desktop, so the two-speed effect is subtle.
- On phones, column stickiness stays off, or the text would slide over the code.

In the code: aspect.css (.apx-dec__num, min-width 900px sticky block), aspect-page.tsx (apx-dec__num spans).
