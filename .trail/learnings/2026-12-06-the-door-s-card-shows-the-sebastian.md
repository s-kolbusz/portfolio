---
title: "The door's card shows the next page's own opening, in that page's colours"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 17, tokens: 37729 }
id: l-3b623a5a
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
---

## Decided
Every subpage must pass `peek` to its ending. Without one, the door shows an empty white card with a shadow; the owner saw this on the aspect page and asked for a complete fix.

The card is a glimpse of the next page as it opens. The agents page opens on ink, so the About page's card to it is dark. About opens on paper, so a card leading to About is paper with a hard 2px ink frame (no fog edge against the paper around it). It carries the next page's label and its title, set like that title, so the words keep their lines when they fly into it. Going through, the veil takes the card's background colour, so a paper card gives a paper-to-paper transition with no dark flash. The owner pointed out that the dark card only worked because the page it leads to is dark.

In the code: aspect-page.tsx SubpageEnd peek (.apx-peek, .apx-peek__q, subpages.about.peek); door.tsx goThrough reads card backgroundColor and the [class*="peek__q"] element.
