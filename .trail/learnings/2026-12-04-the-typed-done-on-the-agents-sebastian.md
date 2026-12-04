---
title: "The typed done on the agents page is labelled with role img, not hidden text, because its flight measures the word's text"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 3, tokens: 34133 }
id: l-b26f1874
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents-page.tsx
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/agents/ok-to-path.tsx
---

## Decided
The final "done" in rule 1's path is made of aria-hidden letters, so its accessible name has to sit on the wrapper. A plain span may not carry aria-label (axe aria-prohibited-attr), so the wrapper got role="img" with the label.

## Tried and ruled out
Adding a visually hidden copy of the word inside the wrapper: the path's flight measures the wrapper's glyph bounds from its textContent, so a hidden copy doubles the measured text and shifts the landing.

## Watch out
Any text added inside a path word changes that measurement; put extra text outside the word element.

In the code: src/components/agents/agents-page.tsx (span.ag-path__w role="img"), src/components/agents/ok-to-path.tsx (glyphs() reads el.textContent).
