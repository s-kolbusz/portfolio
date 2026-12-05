---
title: "iPad blinking in scroll scenes can't be reproduced in Playwright WebKit; ask for a screen recording instead of guessing"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 12, tokens: 30001 }
id: l-95a1d3d7
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/frame-walk.tsx
---

## Decided
On the aspect page the frame's clip-path animates on the main thread. Every keyframe in the scene also gets a constant z-index, so WebKit runs the whole scene off the compositor. Otherwise the photo's transform could move a frame ahead of its clip on a fast iPad scroll. After a rebuild, the old animations are cancelled only once the new ones' `ready` resolves.

## Tried and ruled out
Proving either cause with Playwright WebKit (iPad Pro 11 profile). A frame-by-frame check of opacity and transform during forced rebuilds passed even with the old cancel-at-once code, because headless WebKit applies new scroll-driven animations at once. Playwright can't settle the owner's "jumps, blinks, shows twice" report. The next step is a few seconds of the iPad's screen recording, not another guessed fix.

## Watch out
The z-index lock costs compositor smoothness for every part of the scene. If the recording shows a lag rather than a blink, that lock is the first thing to question.

In the code: frame-walk.tsx play() (zIndex on every keyframe), build() (retire after Promise.all of ready, 1.5px tolerance on the rebuild key).
