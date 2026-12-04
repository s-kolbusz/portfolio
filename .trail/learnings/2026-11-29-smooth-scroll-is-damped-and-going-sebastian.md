---
title: "Smooth scroll is damped, and going through a subpage door morphs the card into the next page's first screen"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 3, tokens: 38634 }
id: l-bd4f6a6b
scope: repo
status: active
replaces: l-ebe2a3a1
src: agent
touches:
  - src/components/ui/smooth-scroller.tsx
  - src/components/subpage/door.tsx
  - src/components/subpage/subpage.css
  - src/components/about/about.css
---

## Decided
Lenis runs on lerp (0.075) for the wheel, not duration + easing; programmatic scrolls that name a duration keep the expo easing from the options. Going through the door uses a view transition: the glimpse card is named door-card and its question door-title; in the update callback the router pushes, and once the new page is in, its .sp-open becomes door-card and its h1 door-title, so the card grows into the first screen and the question becomes the title (owner, 2026-11-29: the title must not vanish and rise again). html[data-door-in] switches off the opening word rise; it goes with the reader's first input more than 1.5 s later. Without view transitions a veil in the card's ground opens to the full screen. The glimpse must look like the next page's first screen (About's glimpse is dark because the agents page opens dark).
The door only goes through on the reader's own pull (wheel, touch, key or pointer since the page showed). A scroll restored by Back springs the band back to rest.

## Tried and ruled out
duration 1.2 + expo easing for the wheel: Lenis restarts the curve on each wheel event at full speed, so scrolling changed speed in steps.
Waiting for the new page with requestAnimationFrame inside the view-transition callback: frames are held during the update, so it timed out after 4 s. Poll with setTimeout.
Going through on any scroll position past the threshold: Back restored the pulled position and sent the reader on again.

## Watch out
A hidden tab aborts the view transition (InvalidStateError); the navigation still happens, and the rejections are caught. The morph itself could not be watched in the hidden test pane; it needs a look in a visible browser.

In the code: src/components/ui/smooth-scroller.tsx, src/components/subpage/door.tsx (goThrough, arrive, pulled/byHand, pageshow), src/components/subpage/subpage.css (.sp-door__veil, data-door-in, ::view-transition rules), src/components/about/about.css (.ab-peek).
