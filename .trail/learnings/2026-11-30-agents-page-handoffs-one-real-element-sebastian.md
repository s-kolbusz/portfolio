---
title: "Agents page handoffs: one real element transformed in place, never two elements crossfaded"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 40, tokens: 892729 }
id: l-fb2ef686
scope: repo
status: active
src: agent
touches:
  - src/components/subpage/scroll-brake.tsx
  - src/components/ui/smooth-scroller.tsx
  - src/lib/wheel-speed.ts
  - src/components/agents/note-to-brief.tsx
  - src/components/agents/open-to-run.tsx
---

## Decided
2026-11-30, handoffs between rules on "Jak pracuję z agentami" (scenario docs/design/2026-11-30-agenci-przekazania.md):
- 3 -> 4 accepted: the session note is ONE sheet rewritten into the brief on the way down (caret deletes findings bottom-up, retypes title and heads into brief lines, types the last line), then it shrinks and lands exactly on rule 4's brief, which takes over invisibly. The sessions drop's clock waits until it lands.
- First screen -> 1 (awaiting verdict): "ja › sprawdzam" does not travel. It holds at the top under the site bar on an ink ground with a soft lower edge (rule 1 text fades under it), shrinks to the list's size as the list arrives, and the list's rows print one by one under it like command output.

## Tried and ruled out
- v1 of 3 -> 4: note folds and flies to the brief, brief fades in on top. Owner: "pomysł dobry, wykonanie jak u leniwego..." - ended in a different place than the new card and crossfaded.
- First screen -> 1 with the line sliding down to dock on the list: owner said it need not move, only shrink.
- Ground under the line fading out with the shrink: rule 1 text showed through the line. Keep the ground until the list is right under it.

## Watch out
- Measure the note from layout + its resting tilt (--tilt), not its drawn box: the reveal moves and turns it.
- The site bar can mount after the page and slide in: look it up in measure and by offsetTop/offsetHeight, re-measure once it exists.
- Writing lenis.virtualScroll.options.wheelMultiplier directly fails eslint react-hooks/immutability; wrap it in a setWheel helper like scroll-brake.tsx.

In the code: src/components/agents/note-to-brief.tsx, open-to-run.tsx, agents.css (.ag-hand, .ag-cmdline, .ag-rows__cmd, .ag-rows[data-print], band paper range cover 48%..74%), sessions-drop.tsx (data-wait), agents-page.tsx (Progress pin at={0.1}).
