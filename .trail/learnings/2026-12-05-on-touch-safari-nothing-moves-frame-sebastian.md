---
title: "On touch Safari nothing moves frame by frame from the scroll against flowing content: native, timed or pinned only"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 6, tokens: 49907 }
id: l-762033fc
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-motion.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/origin-flight.tsx
---

## Decided
Every scroll motion on this site is one of three kinds: carried natively (sticky, flow, or a copy on the moving layer with an animated part that shrinks to zero), triggered and timed (the scroll only starts or reverses a timed animation), or scrubbed only inside a pinned stage. Scroll-linked parallax runs only with a fine pointer. The owner had to point out the iPad shake section by section for a week (2026-12-05) and asked that it be the default from now on, not a fix per section.

## Tried and ruled out
Scroll-scrubbed line reveals, a scroll-scrubbed Zakofy flight with its path planned in screen terms, and scroll-linked parallax: all shook on the iPad, because the native scroll runs ahead of anything animated from the scroll position.

## Watch out
A timed flight between two places on the page can land below the fold when they are more than a screen apart. Here it starts while the editor's preview is in sight, and the page brings the banner up.

In the code: src/components/aspect/aspect-motion.tsx (IntersectionObserver, data-in / data-now, `fine`); origin-flight.tsx (land(), trigger, FLIGHT_MS).
