---
title: "About page photo capsules use real crops from the owner's material, picked to read at pill size"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 30, tokens: 436358 }
id: l-810c9a41
scope: repo
status: active
src: agent
touches:
  - src/components/sections/how-i-work.tsx
  - src/components/sections/how-i-work.css
  - src/components/about/about.css
---

## Decided
On 2026-11-29 the hatched stand-ins in the About ("Kim jestem") headings started getting real images. Fence: the row of panels on the stone wall, cut from the owner's front photo. Energy: the grid-to-house flow cut from his Home Assistant dashboard, and the whole dashboard on the screen in the Home part. aspect-preview: the crop-preview frames (boat and mountains) from the plugin README. Airchos: the green PASS and red FAIL lines from its docs. Wydruk (print) and VCDS stay stand-ins until the owner sends material.

## Tried and ruled out
aspect-preview cut from the dark Payload admin screenshot: at pill size it read as a dark smudge. The light "overlays" README image reads.

## Watch out
A pill is about 3.6:1 and only a few em wide, so pick a crop with a clear shape or colour, not text. The owner's originals live in docs/design/materialy/.

In the code: `Pill` takes `photo`; heading tags `<fence>`, `<energy>`, `<aspect>`, `<airchos>` in aboutPage messages (pl/en); images in website/public/images/about/*-pill.webp and energy-dashboard.webp.
