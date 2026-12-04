---
title: "Rule 2's screen shrinking into rule 3's note was built and rejected as ugly; it does not fit the agents page"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 30, tokens: 170307 }
id: l-89d87750
scope: repo
status: active
src: agent
---

## Tried and ruled out
- 2026-12-01, handoff 2 -> 3 on "Jak pracuję z agentami", direction A from Fable's board ("the screen turns out to be a sheet"). After "Gotowe" the whole pinned rule-2 screen (path plus its text) shrank and tilted into rule 3's note, uncovering rule 3 laid under it; the caret stayed and typed the commit. Built and working at 1440 and 390. Owner: "Wygląda tragicznie i paskudnie... całe przejście, to jak tekst się układa... pomysł był ciekawy, ale implementacja pokazała, jak słaby był. Kompletnie nie pasuje do tej strony."
- Before that: the green caret typing the note's subtitle "commitowana razem ze zmianą" as the only link. Owner: no handoff, no storytelling, boring.

## Watch out
- Fable's static boards made this direction look good. A full-screen transform of a text-heavy page reads badly in motion. Do not trust a board for big moves of text blocks: test a rough moving version before building it fully.
- Rule 2 has z-index 1 (to rise over rule 1); anything meant to show under its pinned stage must drop that.

In the code: path-to-note.tsx, the stage-as-screen parts of ok-to-path.tsx and agents.css (.ag-path__stage[data-pin], .ag-sheet__cur, .ag-r3[data-sheet]), note-commit.tsx data-away/data-clear.
