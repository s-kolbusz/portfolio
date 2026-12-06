---
title: "While the walk photo closes on the editor's photo, the editor's photo is hidden; they swap at the landing"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 2, tokens: 16498 }
id: l-0512905f
scope: repo
status: active
replaces: l-4d15c32e
src: agent
touches:
  - src/components/aspect/frame-walk.tsx
---

## Decided
During the landing (the walk's photo closing onto the editor's photo in the demo) the editor's own photo is hidden and shows again at the landing, in the same frame as the walk's photo goes. On the iPad the closing photo trails the page by about a frame on a fast flick; with both visible that read as two photos ~45 px apart, only while moving (owner, 2026-12-05). With one hidden, a late frame is only a late arrival.

All the opacity hand-overs on the page (first screen to stage, the landing swap) are driven by hand on scroll in one frame, never one on a scroll timeline and its partner by hand.

## Tried and ruled out
Running the landing's transform on its own unlocked layer so WebKit could put it on the compositor in step with the scroll: the owner still saw the offset on the iPad. The layer is kept (harmless), but it is not what fixes this.

In the code: src/components/aspect/frame-walk.tsx: play(..., fill, locked, manual); the editor img animation over [rise, land].
