---
title: "Google Ads images for kolbusz.xyz are cut from the live hero render, with the hero's own text switched off"
author: Sebastian
date: 2026-11-22
branch: redesign/decyzje
cost: { minutes: 5, tokens: 118294 }
id: l-06cf87be
scope: repo
status: active
src: agent
touches:
  - src/components/ui/site-nav/site-nav.css
  - src/components/ui/site-nav/site-nav.tsx
  - public/fonts/mattone/Mattone-Black.woff2
---

## Decided
On 2026-11-22 the owner confirmed the Google Ads campaign is for kolbusz.xyz, not stronypodhale.pl, even though the Ads wizard suggested the stronypodhale.pl logo "from your URL". The image draft uses the real liquid drop and contour lines rendered by the hero, not a redrawn blob. On top of that it sets only the name in Mattone Black and "kolbusz.xyz" in mono, small, because Google limits text on images and the copy belongs in the ad headlines. The square logo is the loader mark: outlined SK with the lower part filled, on ink #2b2620. The 4:1 logo is "Sebastian Kolbusz" in Mattone Black on paper #fbf9f4. The draft still waits for the owner's yes.

## Tried and ruled out
- A green fill in the SK logo read like a flag or a sports badge. The cream fill from the loader is used instead.
- An "SK" box next to "Kolbusz" in the 4:1 logo read oddly. The 4:1 logo is the full name only.

## Watch out
- All hero text is drawn into canvas textures, not the DOM, so hiding DOM elements does not remove it.
- The Playwright MCP browser is often held by another session. A standalone script works.
- The ad links to live kolbusz.xyz, which still shows the old design until the redesign merges.

In the code:
- The capture is a standalone Playwright script using website/node_modules/playwright. It launches Chromium with --use-angle=swiftshader, --enable-unsafe-swiftshader and --ignore-gpu-blocklist, so WebGL renders headless.
- An addInitScript turns CanvasRenderingContext2D fillText and strokeText into no-ops. It also skips fillRect calls with |h|<=6 and |w|>40, which drop the hero rule line.
- The script waits about 16 s on http://localhost:3107/pl at the ad size (for example 1200x628) and hides nextjs-portal and the nav before the screenshot.
- Logos are plain HTML with public/fonts/mattone/Mattone-Black.woff2. The mark uses -webkit-text-stroke plus a background-clip:text gradient with a hard stop at 54%.
