---
title: "The walk photo's landing is a copy on the demo's paper, so the page carries it and only the closing-in is animated"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 4, tokens: 33845 }
id: l-5d222dbb
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/frame-walk.tsx
---

## Decided
For the landing, the stage's photo hands over to a copy placed on the demo's paper at the editor photo's spot. The page's native scroll carries it; its scroll-driven transform adds only the closing-in, which shrinks to nothing as it lands. On the stage's pinned layer the whole on-screen move was animation, and on the iPad animation trails native scroll by about a frame: the photo shook against the editor's frame on a fast flick (owner, 2026-12-05). Moving it to the paper puts the lag where it cannot be seen: it is zero at the landing, where the eye compares the photo with the editor's frame.

## Tried and ruled out
Touch through Lenis (syncTouch) to put scroll and animation on one clock: ruled out earlier, because swipes felt detached (see the smooth-scroller comment).

## Watch out
The hand-overs overlap by a pixel, never gap: the stage's photo goes at rise+1.5 px, and the copy shows under 1.5 px in. Both are hand-driven in one frame.

In the code: src/components/aspect/frame-walk.tsx, `lander` (.apx-walk__lander), appended to the demo element.
