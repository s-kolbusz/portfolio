---
title: "Every site icon is plain SK as in the site bar; SK with the drop as a full stop read like piczura's logo"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 1, tokens: 9159 }
id: l-abc29260
scope: repo
status: active
replaces: l-1714acad
src: agent
touches:
  - scripts/icons/generate-icons.mjs
  - public/favicon.ico
  - public/apple-touch-icon.png
  - src/app/manifest.ts
---

## Decided
On 2026-12-04 the owner settled the icon set: SK as it stands in the site bar, paper on ink, Mattone Black, at every size (tab 16/32/48, phone 180, manifest 192/512 and a maskable 512).

## Tried and ruled out
- SK with the hero's drop as a full stop on phone icons: briefly approved, then dropped the same day because it looked copied from piczura.com's logo. At tab sizes it also shrank the drop to a few green pixels.
- The loader mark (outlined SK, half filled) and a letterless drop crop: not chosen.
- The drop behind the letters: ragged edges, read as a sports badge. A code-drawn glossy drop: the owner rejects code-drawn pictograms.

## Watch out
- Icons are files: rebuild them with the script after changing the mark or font.
- No SVG icon: Mattone text in an SVG favicon would need the font embedded; PNG-in-ICO is used.

In the code: scripts/icons/generate-icons.mjs (node scripts/icons/generate-icons.mjs, Playwright Chromium), public/favicon.ico, public/apple-touch-icon.png, public/icon-*.png, src/app/manifest.ts, icons in both root layouts.
