---
title: "On the agents page the handoff from rule 2 to rule 3 is about how the huge title arrives, not about carrying Done or the note"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 16, tokens: 108908 }
id: l-54b9880b
scope: repo
status: active
src: agent
touches:
  - src/components/ui/site-nav/site-nav.css
  - src/components/agents/files-title.tsx
---

## Decided
2026-12-01, owner: the 2 -> 3 handoff on "Jak pracuję z agentami" is the arrival of rule 3's huge title "Decyzje żyją w plikach, nie w rozmowie." The title pulls the eye by itself, so nothing else may move while it comes. Built (verdict pending): rule 2 goes on up at a third of the page's speed while rule 3's desk slides over it with its hard edge; the title's lines come up at different speeds (the last one lags 0.6 of the distance still to go) and close up exactly when the desk fills the screen; after a short beat "nie w rozmowie." leaves the screen to the left at its own pace (the conversation goes, the files stay), replacing the old greying; only then do rule 3's text and note reveal. A wheel waits at the wall; a finger is never held and drags the line out with the scroll.

## Tried and ruled out
- The green caret carrying on from "Gotowe" to type the title and the note, and "Gotowe" docked at the top as a terminal row with the note rising to it: owner said this focuses on "Gotowe" and the sheet and pulls attention away from the title.
- Rule 2 frozen and the desk sliding over it, the title alone, then greying: owner called it a dull slide; asked for parallax and creativity.

## Watch out
- Rule 2 may only start to sink once its text is up where it is read, or the desk covers it unread (computed from the text's height and its gap to rule 3).
- On touch, rule 3's text must not wait for the line once the reader scrolls on, or an empty desk comes up.

In the code: src/components/agents/files-title.tsx (LAG, SINK, LEAVE, BEAT, READ_AT), agents-page.tsx (.ag-r3__w word spans), agents.css (.ag-r3[data-wait] gating, .ag-r3 z-index 2), ok-to-path.tsx measure() clears r2's transform.
