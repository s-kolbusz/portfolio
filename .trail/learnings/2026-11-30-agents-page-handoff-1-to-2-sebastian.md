---
title: "Agents page handoff 1 to 2: rule 1's Done stays at the bottom and becomes the last line of the path"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 12, tokens: 107133 }
id: l-a19d9305
scope: repo
status: active
src: agent
touches:
  - src/components/agents/ok-to-path.tsx
---

## Decided
2026-11-30, owner picked "end of the path" for handoff 1 -> 2 on "Jak pracuję z agentami": the green "Gotowe" from rule 1 is held at the bottom of the screen while rule 2's paper rises under it, shrinks to the path's word size on a paper strip with a soft upper edge (the path comes up out from under it), greys like an unread step and lands pixel-exact on a new last path line "Gotowe" under "weryfikacja". That line fills green when the reading line reaches it. The path now has six lines, so the reading line runs over 6 steps. Built; owner's verdict on the result still pending.

## Tried and ruled out
- Retyping "Gotowe" into "weryfikacja" with a caret (like 3 -> 4): offered, not chosen; it changes the word's meaning on the way, against the scenario rule that the handed thing keeps its meaning.

## Watch out
- Rule 2's paper rises over the pinned run before the pin lets go (negative margin-top), so the handoff must start when that paper reaches "Gotowe", not at the pin's end, or the word is covered for a moment.
- On phones "Gotowe" stands mid-screen with its note under it: the note has to fade as the word lifts off, or it scrolls through the held word.

In the code: src/components/agents/ok-to-path.tsx (start = min(track end, r2 top - word bottom)), agents.css (.ag-okfly, .ag-okground, li[data-ok], --d uses * 6, .ag-r2 margin-top -14svh desktop / -20svh phones), agents-page.tsx (li data-ok after the path words).
