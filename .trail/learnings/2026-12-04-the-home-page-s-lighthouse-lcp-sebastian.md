---
title: "The home page's Lighthouse LCP comes from a hidden copy of the name under the loading board, because the hero is all canvas"
author: Sebastian
date: 2026-12-04
branch: perf/no-motion
cost: { minutes: 35, tokens: 289161 }
id: l-712ccf51
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents-page.tsx
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/canvas/liquid-hero/terrain.ts
  - src/components/sections/hero.tsx
  - "src/app/[locale]/layout.tsx"
  - src/components/canvas/liquid-hero/liquid-hero.css
  - src/components/subpage/subpage-frame.tsx
  - src/components/sections/how-i-work-case.tsx
---

## Decided
On 2026-12-04 the owner agreed to speed-ups only if they change nothing on screen. The hero (name, lines, loader) is drawn on canvas, which browsers never count for Largest Contentful Paint, so Lighthouse measured the small TILT button that appears only once the hero is ready: LCP ~10 s, score 64. A server-rendered copy of the name now sits under the opaque loading board, in the board's colour, and is removed before the board ever opens. Lighthouse mobile: LCP 1.4 s, score 93-94 (5/5 runs). The /agents and /about scores (73 and 93 → 99-100) came from preloading Mattone alone: the font swapping in after first paint was their whole CLS, and its reflow also made a late sentence the LCP.

## Tried and ruled out
Rendering the hidden name only while the hero is in its 'pending' (pre-hydration) mode: in 1 of 3 runs hydration removed it before the first paint, so LCP fell back to the TILT button. It now stays two animation frames after hydration.
Dropping Fraunces and JetBrains Mono from the root layout: JetBrains Mono is visible in the reduced-motion static hero ("See the work"), so only Fraunces lost its preload.

## Watch out
On a reload below the top the loader skips its show and removes the board at once; the hidden name must go in that same frame, or a dark block flashes. A CSS :has() rule on the loader canvas getting an inline style does that.
Poster images of the piczura recordings are set from script at the moment the recordings start loading (2.5 screens before the act); `preload="none"` on a video does not stop its poster from downloading.

In the code: src/components/sections/hero.tsx (`.lq-paint`, `painted` state, TERRAIN_URL preload), src/components/canvas/liquid-hero/liquid-hero.css (`.lq-paint`, `.lq-stage:has(.ld[style])`), src/components/subpage/subpage-frame.tsx (Mattone preload), src/components/sections/how-i-work-case.tsx (`v.poster`), src/components/canvas/liquid-hero/terrain.ts (`terrain-1.bin`: gzip of int16 [w,h,x,y,w,h,first,deltas], 137 KB vs 320 KB br JSON).
