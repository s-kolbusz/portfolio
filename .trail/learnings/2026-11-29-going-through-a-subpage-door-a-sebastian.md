---
title: "Going through a subpage door: a veil opens from the card and the next page's title flies in from the card's question; no view transition"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 3, tokens: 28370 }
id: l-0b02afe9
scope: repo
status: active
replaces: l-bd4f6a6b
src: agent
touches:
  - src/components/subpage/door.tsx
  - src/components/ui/smooth-scroller.tsx
---

## Decided
Wheel scrolling uses Lenis lerp 0.075; scrolls that name a duration keep the expo easing. Going through the door: a fixed veil in the card's colour opens from the card to the full screen and carries a copy of the card's question. The router pushes at 0.56 s. On the new page DoorArrival (in SubpageEnd) reads sessionStorage 'door-title' and animates the h1 from the question's place and size into its own. html[data-door-in] stops the h1 words from rising again. The door only goes through on the reader's own input, so a scroll restored by Back springs back.

## Tried and ruled out
View transitions (document.startViewTransition around router.push): the page froze and lost its scrollbar while the route rendered, and Back became unreliable (owner, 2026-11-29). lenis.stop() during the veil: it sets overflow hidden, so the scrollbar vanished. requestAnimationFrame to start the veil: frames do not run in a hidden tab; a forced style read is enough.

## Watch out
The card (peek) must look like the next page's first screen: About's card is dark because the agents page opens dark.

In the code: src/components/subpage/door.tsx (goThrough, DoorArrival), subpage-frame.tsx, subpage.css (.sp-door__veil, .sp-door__words, data-door-in), src/components/ui/smooth-scroller.tsx.
