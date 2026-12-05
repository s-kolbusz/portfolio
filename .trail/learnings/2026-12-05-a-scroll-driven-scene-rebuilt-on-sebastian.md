---
title: "A scroll-driven scene rebuilt on every page resize blinks on the iPad; rebuild only when its inputs move, and swap without a gap"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 1, tokens: 1712 }
id: l-700a9c8b
scope: repo
status: active
src: agent
---

## Decided
A scroll-played scene keeps a rounded key of its inputs: screen height, box size, track position, and the rects it hands over to and from. It rebuilds only when that key changes, because the body's height changes many times while scrolling and almost none of those changes move the scene. On a rebuild the new animations go on before the old ones are cancelled. Otherwise one frame plays with no animation at all.

## Tried and ruled out
Rebuilding from a ResizeObserver on document.body by cancelling everything first. It fails because images below load, the demo mounts and the browser bar changes size. Each of those left one frame with no animation: the photo jumped to its untransformed place and the first screen's photo came back. The owner saw it on the iPad as random blinks.

## Watch out
- Size what a scene measures by the small viewport, not innerHeight. Otherwise the iPad/iPhone bar resizes the demo's editor mid-scroll and moves the landing target.
- Playwright can't reproduce the bar, so count Element.animate calls during a scripted scroll. One rebuild, when the editor mounts, is the expected count.

In the code: frame-walk.tsx build() (`built` key, `retire()`); aspect-demo.tsx fit() uses screenH().
