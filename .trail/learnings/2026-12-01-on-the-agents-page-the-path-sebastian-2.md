---
title: "On the agents page the path is typed by the scroll, key by key, with a braked wheel, not by a caret on its own clock"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 6, tokens: 31573 }
id: l-75108d98
scope: repo
status: active
replaces: l-4417c27f
src: agent
touches:
  - docs/design/2026-11-30-agenci-przekazania.md
  - src/components/agents/agents-page.tsx
  - src/components/agents/agents.css
  - src/components/agents/dark-bar.tsx
  - src/components/agents/files-title.tsx
  - src/components/agents/me-lift.tsx
  - src/components/agents/note-to-brief.tsx
  - src/components/agents/ok-to-path.tsx
  - src/components/agents/open-to-run.tsx
  - src/components/agents/progress.tsx
---

## Decided
2026-12-02, owner reversed the 2026-12-01 choice: the caret typing the path at its own pace was "mega frustrating" because it did not speed up when he scrolled faster. Every key is now a stretch of the scroll inside the pinned path; within each step's stride there is a beat, the word, then Enter. The wheel is braked to 0.45 while the line is written, so it still reads as typing. "Gotowe" turns green once its last key is typed and a little more scroll has passed. The wall that held the wheel until the caret finished is gone.

## Tried and ruled out
- Letters tied directly to scroll with no brake (2026-12-01): too fast on quick scrolls.
- The caret on its own clock (2026-12-01): did not follow the reader; frustrating.

## Watch out
- Keep a small hysteresis: a scroll resting a hair short of a key must not take that key back and type it again.

In the code: ok-to-path.tsx tapeAt() (beat 0.14, word to 0.78, Enter at 0.9 of each stride; final word 0.12..0.7 after the last step), the 0.45 brake in write(), the data-idle 420 ms timeout.
