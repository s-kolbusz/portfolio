---
title: "A liquid drop used as a sentence's full stop is sized from the type, not the screen"
author: Sebastian
date: 2026-11-21
branch: redesign/decyzje
cost: { minutes: 29, tokens: 129983 }
id: l-39464fb9
scope: repo
status: active
src: agent
touches:
  - public/video/act4/piczura-jelenie.jpg
  - public/video/act4/piczura-jelenie.mp4
  - public/video/act4/piczura-miasto.jpg
  - public/video/act4/piczura-miasto.mp4
  - public/video/act4/piczura-verdi.jpg
  - public/video/act4/piczura-verdi.mp4
  - public/video/act4/piczura-wybiegi.jpg
  - public/video/act4/piczura-wybiegi.mp4
  - src/components/sections/how-i-work-case.css
  - src/components/sections/how-i-work-case.tsx
---

## Decided
In act 4 the liquid drop stands in for a sentence's full stop (line 1 and the close). Its radius comes from the sentence's font size (about 0.36 × font size). Its centre sits one radius above the baseline and about 1.5 radii right of the stop's box.

## Tried and ruled out
A radius from the screen height (about 4.5% of H, clamped 22–46 px). The drop came out as tall as a line of 59 px Mattone, so it climbed onto the line above and covered words ("zajmuję się", "tam, gdzie").

## Watch out
Measure the stop's box (a transparent "." span after the last word) with layout only: the words rise with transforms, which do not move it. The ready2order and hero drops are a different case: they are scene bodies, not punctuation.

In the code: website/src/components/sections/how-i-work-end.tsx measure() (R = fs * 0.36, ends[] from .ce-stop); line 1's equivalent is readDot() in how-i-work-relay.tsx.
