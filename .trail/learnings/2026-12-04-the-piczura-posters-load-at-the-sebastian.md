---
title: "The piczura posters load at the visitor's first move, not with the page and not right after load"
author: Sebastian
date: 2026-12-04
branch: perf/no-motion
cost: { minutes: 15, tokens: 68632 }
id: l-2b195923
scope: repo
status: active
src: agent
touches:
  - src/components/sections/how-i-work-case.tsx
  - src/components/sections/ready2order-scene.tsx
  - vercel.json
  - public/hero/terrain-1.bin
  - "src/app/[locale]/layout.tsx"
  - src/components/canvas/liquid-hero/liquid-hero.css
  - src/components/canvas/liquid-hero/terrain.test.ts
  - src/components/canvas/liquid-hero/terrain.ts
  - src/components/sections/hero.tsx
  - src/components/subpage/subpage-frame.tsx
---

## Decided
The four poster JPGs of the piczura recordings (about 645 KB) are set on the videos at the visitor's first scroll, wheel, touch, pointer press or key press, and again when the section comes within 2.5 screens. A jump from the menu straight to piczura.com always follows the click that opens the menu, so the posters are on their way before the clips show.

## Tried and ruled out
- Posters in the HTML: fetched with the page, they took the hero's bandwidth.
- Posters only when the section is 2.5 screens away: a menu jump on a slow line showed an empty frame first.
- Posters after the load event (idle callback): load fires before the hero fetches its own files, so the posters shared the line with them and Lighthouse's page weight went back to 1.8 MB.

## Watch out
Lighthouse never interacts, so it does not see the posters; a real visitor does. Lighthouse on this Mac is unreliable while other sessions build (load average above 10 gave TBT over 1 s); compare builds only on a quiet machine.

In the code: src/components/sections/how-i-work-case.tsx (MOVES, posters()), the near block in draw().
