---
title: "The browser tab shows plain SK; phones and the manifest show SK with the hero's drop as its full stop"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 4, tokens: 50328 }
id: l-1714acad
scope: repo
status: active
src: agent
touches:
  - public/apple-touch-icon.png
  - public/favicon.ico
  - public/icon-192.png
  - public/icon-512.png
  - public/icon-maskable-512.png
  - scripts/icons/drop.png
  - scripts/icons/generate-icons.mjs
  - "src/app/[locale]/layout.tsx"
---

## Decided
On 2026-12-04 the owner chose the icon set: the tab icon is SK as in the site bar (paper on ink, Mattone Black); the 180/192/512 icons add the real drop from the hero render after the K. He picked it over the loader mark (outlined SK, half filled) and over a letterless drop.

## Tried and ruled out
- SK with the drop at 16/32 px: the letters had to shrink and the drop became a few green pixels that look like a glitch.
- The drop behind the letters: ragged keyed edges, read as a sports badge (a green SK fill was already ruled out on 2026-11-22).
- A drop drawn in code with gloss and contour lines: the owner rejects code-drawn pictograms and a glossy blob; only crops of the real render are used.

## Watch out
- The icons are files, not code: rebuild them with the script after changing the mark, fonts or drop.
- No SVG icon: Mattone text in an SVG favicon would need the font embedded; PNG-in-ICO is used instead.

In the code: scripts/icons/generate-icons.mjs (node scripts/icons/generate-icons.mjs, Playwright Chromium), scripts/icons/drop.png (hero render with fillText off, paper keyed out where green minus red < 30), public/favicon.ico, public/apple-touch-icon.png, public/icon-*.png, src/app/manifest.ts, icons in both root layouts.
