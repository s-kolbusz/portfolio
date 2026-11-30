---
title: "Going through a subpage door: the veil opens from the card, stays until the next page is in, and the title flies from the card's question"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 11, tokens: 66477 }
id: l-6e1af061
scope: repo
status: active
replaces: l-0b02afe9
src: agent
touches:
  - src/components/subpage/door.tsx
  - src/components/about/about.css
  - src/components/ui/smooth-scroller.tsx
---

## Decided
The veil (card colour, a copy of the card's question inside) opens from the card to the full screen. The router pushes at 0.56 s. DoorArrival on the next page removes the veil in its layout effect and animates the h1 from the question's place and size. The card's question wraps like the title (About: max-width 8em), so the lines do not change mid-flight. Wheel input is swallowed from going through until 0.9 s after arrival, because trackpad inertia scrolled the new page.

## Tried and ruled out
View transitions: they froze the page, hid the scrollbar and made Back unreliable. Removing the veil in the old Door's cleanup: a white frame showed between the pages. Running DoorArrival once on mount: the frame is shared, so React reuses the instance and it never ran on the next page; it is keyed on the pathname. Comparing location.pathname with next.href: next.href has no /v2/<locale> prefix.

## Watch out
Motion could not be judged in the hidden browser pane. Use Playwright with the cached Chrome for Testing and take screenshots in a loop (scratchpad door/run.mjs pattern).

In the code: src/components/subpage/door.tsx, subpage-frame.tsx, subpage.css, src/components/about/about.css (.ab-peek, .ab-peek__q), src/components/ui/smooth-scroller.tsx.
