---
title: "About page on phones: the page is held still while a step plays, like the stops on wider screens; blank room was rejected"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 16, tokens: 114591 }
id: l-c4685393
scope: repo
status: active
replaces: l-6e2e928c
src: agent
touches:
  - src/components/about/stop.tsx
---

## Decided
On 2026-12-01 the owner asked for phones to work like wider screens: the content stands still while the scroll plays a step. Each step that would wait for the one before while already on the screen registers a hold; the page's content (the children of every part and of the first screen) is moved down on the scroll timeline by the scroll it has been held for, and the ending (contact and door) gets room as long as all holds together. No frames or plans first: he wanted it built right away.

## Tried and ruled out
Blank margins in the column before each waiting step (same day): the order was right, but whole screens showed one line or nothing. Rejected outright as a patch; the owner said the space was meant for the hold, not to stay empty.

## Watch out
- Holds are ordered by place and, at one place, part by part; a heading's calm lead must never reach back above the previous part's holds, or the parts move one another's holds without end.
- The parts' own boxes are not moved: the site bar measures them for its scale (site-nav.tsx). Only their children are.
- The contact is not moved (its motion is a CSS view timeline on its own layout box), so its hold is computed from its layout minus the room.

In the code: src/components/about/stop.tsx (holdsFor, wait, commitHolds, playHolds, pageY subtracts the hold), home-story.tsx, print-opens.tsx, part-story.tsx. Wider screens unchanged except longer stops (about-page.tsx PRINT_STOP 1.5, work 0.85).
