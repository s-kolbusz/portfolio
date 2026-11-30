---
title: "The About printer pill is a slice of the print head photo; the photo opens out of it in one smooth move, with no imitated printing"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 5, tokens: 50431 }
id: l-91cfe4a6
scope: repo
status: active
replaces: l-96c8e682
src: agent
---

## Decided
On 2026-11-30 the owner sent two photos of his rebuilt Creality K1 and confirmed everything purple, green and orange on them is his own print. The Printer heading pill is a slice of the head photo across the green shroud (fan and honeycomb side). On scroll the slice leaves the pill (empty capsule stays) and flies to its own place in the head photo, and the photo opens out of it on every side in one smooth move, like the fence. The flight leads and the opening follows, overlapping, so the photo opens mostly once it is out of the heading and does not cover its words. The whole printer's front photo stands above the head photo's lower corner. Phones: no flight, the capsule opens in place.

## Tried and ruled out
- Printing the photo up in hard layer steps (and the price sentence entering in steps): the owner said it looks like an old CRT drawing line by line and says nothing about 3D printing to someone who does not know it. Do not imitate printing with steps or scanlines; a code-drawn nozzle would be a pictogram. The printed parts in the photos are the proof.

## Watch out
- Purple braided cable sleeve is probably fabric, not a print; copy must not claim it.

In the code: src/components/about/print-opens.tsx (two WAAPI animations on the head image: transform to home by 55% of the stretch, clip-path opening from 20%; START 0.6, OPEN 0.6, DONE 0.1, PHONE_AT 0.62); about-page.tsx PRINT_PILL, PRINT_CROP 340,1180,560x156 of 1500x2000; public/images/about/printer-{pill,head,front}.webp; about.css .ab-prn__head/.ab-prn__front, .ab-calc rises as one piece.
