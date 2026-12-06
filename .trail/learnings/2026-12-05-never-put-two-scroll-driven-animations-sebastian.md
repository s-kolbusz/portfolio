---
title: Never put two scroll-driven animations on one property of one element and count on fill to keep them apart
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 12, tokens: 21983 }
id: l-3fbc4f83
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/frame-walk.tsx
---

## Tried and ruled out
On the aspect page the photo's layer had two transform animations: the way in, with fill 'backwards', and the landing, with fill 'forwards'. It also had two opacity ones. That works in Chromium and Playwright WebKit. On the owner's iPad, Safari at times applied the landing's first frame at the top of the page, because it took the forwards fill outside its range. The full-size photo was left over the first screen.

## Decided
One element gets one animation per property, spanning the whole scroll range, with a stated value at every point (the way in, a hold, the landing; hidden, shown, gone). Build the keyframes from {at: scrollY, value} lists and turn them into offsets.

## Watch out
Playwright doesn't show this fault. Check against an iPad screenshot or recording.

In the code: frame-walk.tsx build(): `moves`, `shows`, `span()`.
