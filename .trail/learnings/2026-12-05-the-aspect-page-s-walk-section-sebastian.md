---
title: "The aspect page's walk section must not get a z-index: the photo has to rise above the demo"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 2, tokens: 16090 }
id: l-238cb358
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect.css
---

## Tried and ruled out
Giving the walk section a z-index so its stage lies over the standing first screen. It made the section a stacking context, so the photo's own layer (z 3) could no longer go above the demo (z 2). On the owner's iPad recording the photo slid under the demo instead of landing on the editor. The position-only landing check missed it.

## Decided
The section has no z-index. The stage paints over the first screen anyway, because it comes later in the page. The landing check now also probes what is on top at the photo's middle (elementFromPoint, with pointer-events enabled on the photo layers for the probe).

## Watch out
A check that only compares rects can't see layering. For any handoff between layers, also assert what is on top.

In the code: aspect.css .apx-walk (no z-index), .apx-demo z-index 2, .apx-walk__float z-index 3.
