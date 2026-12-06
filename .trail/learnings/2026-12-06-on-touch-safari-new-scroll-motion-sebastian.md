---
title: "On touch Safari, new scroll motion is native, timed or checked on the iPad; a motion the owner approved on his iPad stays as it is"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 3, tokens: 19395 }
id: l-f2cefdc4
scope: repo
status: active
replaces: l-762033fc
src: agent
touches:
  - src/components/aspect/origin-flight.tsx
---

## Decided
New scroll motion on this site is one of: carried natively (sticky, flow, a copy on the moving layer), triggered and timed (the scroll only starts or reverses it), or scroll-scrubbed only where the owner has checked it on his iPad. Scroll-linked parallax runs only with a fine pointer. What shakes on iOS Safari is an element placed against the screen, or moved relative to the page by an amount from the scroll (parallax), while the native scroll runs a frame ahead of JS.

A motion the owner has approved on his iPad is not rebuilt because of this rule. On 2026-12-06 the demo-to-Zakofy photo flight, scrubbed by the scroll and approved by him, had been turned into a timed flight in the same change that made parallax desktop-only. He found the timed flight broken and the scrubbed one restored. The Zakofy shake he had reported was most likely the cards' parallax.

## Watch out
When the owner reports shake in a section, find the one element that shakes and change that, not every motion in the section.

In the code: src/components/aspect/origin-flight.tsx (scrubbed flight, restored from 5a0d8303, plus data-wait / data-landed for the text), aspect-motion.tsx (`fine` gates parallax).
