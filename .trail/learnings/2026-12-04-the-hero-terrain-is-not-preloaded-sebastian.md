---
title: "The hero terrain is not preloaded, because Safari downloaded it twice"
author: Sebastian
date: 2026-12-04
branch: perf/no-motion
cost: { minutes: 23, tokens: 20346 }
id: l-9c6751ac
scope: repo
status: active
src: agent
touches:
  - public/hero/terrain-1.bin
  - "src/app/[locale]/layout.tsx"
  - src/components/canvas/liquid-hero/liquid-hero.css
  - src/components/canvas/liquid-hero/terrain.test.ts
  - src/components/canvas/liquid-hero/terrain.ts
  - src/components/sections/hero.tsx
  - src/components/sections/how-i-work-case.tsx
  - src/components/sections/ready2order-scene.tsx
  - src/components/subpage/subpage-frame.tsx
  - vercel.json
---

## Tried and ruled out
On 2026-12-04 the hero terrain was preloaded with the page (React preload, as: fetch, crossOrigin anonymous). Chromium reused it for the loader's fetch, but WebKit fetched the file a second time (2 requests of 137 KB in every WebKit run). It also cost reduced-motion and no-WebGL visitors a file they never use. With the hidden name under the loading board, the home page's LCP no longer depends on the terrain, so the preload was dropped.

## Watch out
A browser that suddenly shows the static hero, flat cut-out drops in ready2order and a flat circle has WebGL blocked for that origin (it happens after GPU context losses); a full browser restart brings it back. A one-off ?pomiar reading of ~40 ms a step on the owner's Mac mini M4 was transient the same way: the same build measures 0.7-1.0 ms a step at his window size.

In the code: src/components/canvas/liquid-hero/terrain.ts (TERRAIN_URL, fetched only by loadTerrain); src/components/sections/hero.tsx (no terrain preload, only FONT_FILES).
