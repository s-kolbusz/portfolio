---
title: "On the agents page one terminal caret writes the path at its own pace, with hysteresis so scroll jitter never makes it start and erase a word"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 39, tokens: 826068 }
id: l-4417c27f
scope: repo
status: active
src: agent
---

## Decided
2026-12-01, handoff 1 -> 2 ("Jak pracuję z agentami"): on paper rule 1's "Gotowe" is ink, a green caret erases it while it flies, so the path starts from an empty line; the caret types each step word, pauses, Enter, next line; after the last step it types "Gotowe", which then turns green. Owner accepted ("jest ok").

## Tried and ruled out
- Letters tied directly to scroll progress: everything happened at once on fast scrolls; owner: unnatural, too fast.
- Erasing after landing on the path: the path must never start with "Gotowe".
- Typing steps at ~60 ms/letter: too fast and mechanical; ~105 ms + jitter, 340 ms before Enter.

## Watch out
- Scroll jitter at rest (trackpads) flipped the requested step across its threshold, so the caret typed and erased the same letter in a loop. Ask for a step 30% into its row; take it back only once the scroll is above the row.
- Repaint only when a key falls, not on every scroll frame.

In the code: ok-to-path.tsx (tape `at`/`goal`, `starts`, `finalAt`, `pace()`, `paint()`, hysteresis on `want`), agents-page.tsx (`.ag-path__l`, `.ag-ok__l`, `.ag-ok__cur`), agents.css (`data-cur`, `data-idle` blink, `data-done`, `--cx`).
