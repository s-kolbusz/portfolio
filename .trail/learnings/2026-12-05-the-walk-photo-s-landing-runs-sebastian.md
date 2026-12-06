---
title: "The walk photo's landing runs on its own layer on the compositor, so it keeps step with the page on iPad"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 2, tokens: 17243 }
id: l-4d15c32e
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/frame-walk.tsx
---

## Decided
The landing (the walk's photo closing onto the editor's photo in the demo) is a separate wrapper layer whose transform animation is not locked to the main thread. The scroll carries the editor's photo natively, on the compositor; a main-thread landing trailed it by one frame, and on a fast iPad flick the owner saw two photos about 45 px apart, only while moving (2026-12-05).

## Watch out
Only the landing can run unlocked: while it moves, nothing it carries changes (the frame's clip is still by then). The way in (intro) and the walk stay locked with the constant zIndex keyframe, because there the photo's transform must keep step with its clip-path, which cannot run on the compositor.

In the code: src/components/aspect/frame-walk.tsx: landRef / .apx-walk__land, play(..., 'both', false); its transform-origin is the lift's corner so place() serves both layers.
