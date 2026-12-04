---
title: "On phones the sentence from Linear's document travels down into rule 6 as one line, moved by the page's scroll, never swapped in place"
author: Sebastian
date: 2026-12-04
branch: redesign/decyzje
cost: { minutes: 18, tokens: 202099 }
id: l-07af6b08
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents.css
---

## Decided
2026-12-04, owner ("Działa, commituj") after calling the phone version "no idea at all": on touch phones the handoff 5 -> 6 keeps the 2026-12-02 choreography. Where Linear's document lets go, rule 6's first line takes the document line's exact place (source hidden, target shown at one scroll position) and eases down into its own place over a short stretch, its colour and weight turning from the document's to rule 6's; then its end is typed. It is the real paragraph, animated by a ScrollTimeline of the page in px (no copy fixed to the screen), so the browser moves it with the scroll and nothing trembles. Tablets (touch, wider than 700) keep no flight; desktop keeps its script.
## Tried and ruled out
- A hard cut at one scroll position (the sentence disappears from the document and appears in rule 6): fixed the duplicate sentence but read as a swap with no motion, and left the bare head floating on ink. Rejected by the owner.
## Watch out
- Linear's half (.ag-split__linear) is z-index 3 over rule 6; the line must pass over the document's head, so from the handover the half drops to z-index 0 (animated on the same timeline).
- Measure rule 6's line with the flight's animations dropped: getComputedStyle reads the animated colour and weight, and a remeasure would make the flight go from the document's look to itself.
- The document's line is weight 500, rule 6's 400 with opacity .72 colour: without animating both the handover looks like a jump to grey.
In the code: linear-to-board.tsx (Flight, boardOnTouch's `if (fly)` block, `flight` set at the end of measure(), onTouch.drop()).
