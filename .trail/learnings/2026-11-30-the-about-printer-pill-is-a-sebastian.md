---
title: The About printer pill is a slice of the print head photo; it lands in place and the photo is printed up from it in hard steps
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 13, tokens: 121892 }
id: l-96c8e682
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents-page.tsx
  - src/components/agents/agents.css
  - src/components/agents/sessions-drop.tsx
  - src/components/subpage/door.tsx
  - src/components/subpage/scroll-brake.tsx
  - src/components/subpage/subpage-frame.tsx
  - src/components/subpage/subpage.css
  - src/components/ui/smooth-scroller.tsx
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
---

## Decided
On 2026-11-30 the owner sent two photos of his rebuilt Creality K1 (the print head close up, the whole printer from the front) and confirmed everything purple, green and orange on them is his own print, used even in the printer itself. The Printer heading pill is a slice of the head photo across the green shroud (fan plus honeycomb side, reads at pill size). On scroll the slice leaves the pill (empty capsule stays), flies to its own place in the head photo at full scale, settles to full width down to the bed, then the rest is printed upward in 14 hard steps. The front photo of the whole printer stands at the head photo's lower corner, above it, like the printer by its own print. Phones: no flight; the capsule stands where the slice lies and grows, then prints up.

## Tried and ruled out
- A stand-in "photo of a print": no separate print exists; the printed parts on the printer are the proof.
- The old CSS view-timeline ab-print-up on the whole photo: replaced, it repeated a generic reveal.

## Watch out
- The print stretch is clamped so it finishes before the photo's top reaches 10% of the screen; at 1440 that is only ~225px of scrolling.
- Purple braided cable sleeve is probably fabric, not a print; copy must not claim it.

In the code: src/components/about/print-opens.tsx (START 0.6, FLY 0.18, SETTLE 0.06, PRINT 0.5, LAYERS 14, DONE 0.1, PHONE_AT 0.62, PHONE_GROW 0.12); about-page.tsx PRINT_PILL, PRINT_CROP 340,1180,560x156 of 1500x2000; images public/images/about/printer-{pill,head,front}.webp; about.css .ab-prn__head/.ab-prn__front, .ab-path[data-ab-print].
