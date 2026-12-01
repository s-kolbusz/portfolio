---
title: "About page on phones: blank room in the column to keep steps one at a time was rejected outright"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 15, tokens: 407656 }
id: l-6e2e928c
scope: repo
status: active
src: agent
touches:
  - src/components/about/stop.tsx
  - src/components/about/print-opens.tsx
  - src/components/about/part-story.tsx
---

## Tried and ruled out
On 2026-12-01 the phone (390 px) About page got JS-measured margins ("rooms") before every step that would otherwise wait hidden on screen: before the Home story, the screen, each decision, the price, the next part and the contact. The order became exactly right (no part started before the previous decision stood, contact after a calm), but the column grew by about 3.6 screens and whole screens showed one line or nothing. The owner rejected it in the strongest terms: empty space is not storytelling, and the phone must carry the same quality and story as desktop, not a padded copy. Reverted the same hour.

## Decided
Phone motion problems on this page are not fixed by layout padding or timing alone. The phone needs its own designed choreography (shown in frames first), at desktop quality.

## Watch out
- The real cause on phones: each part's steps need about 0.4 screens more scroll than the column gives, so steps chain and wait hidden (riseLines caps the wait at +0.42 screens). Any fix must change what happens on the phone, not add blank paper.
- The owner also finds finger scrolling on the page heavy and jumpy (Lenis on touch); that is separate from the choreography.

In the code: src/components/about/stop.tsx (riseLines cap), home-story.tsx, print-opens.tsx, part-story.tsx. Kept from the same session: wider screens' stops lengthened so the last steps end inside them (about-page.tsx PRINT_STOP 1.5, work Stop len 0.85).
