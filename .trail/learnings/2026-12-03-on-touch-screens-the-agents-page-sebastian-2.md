---
title: "On touch screens the agents page keeps its pinned scenes, built like the home page's pinned scenes, with no fixed copies and scroll anchoring off"
author: Sebastian
date: 2026-12-03
branch: redesign/decyzje
cost: { minutes: 13, tokens: 22269 }
id: l-0dd47ca5
scope: repo
status: active
replaces: l-85098f4c
src: agent
---

## Decided
2026-12-03, owner: on phones and iPad the agents page holds its scenes like desktop (rule 1, the path, rule 2, rule 4, Linear's document); removing the holds was rejected outright. The working reference on his iPhone is the home page's pinned scenes (ready2order), not /about (which holds nothing on phones). Holds are CSS sticky set at measure time; no position: fixed copies and no copy/original swaps on touch; handoffs that flew a copy are edits in place.

## Tried and ruled out
- No holds on touch, everything on its own ViewTimeline (the /about phone way): rejected by the owner the same day.
- Fixed copies plus script-driven swaps (2026-12-02): trembled on iPhone and iPad.

## Watch out
- WebKit's scroll anchoring scrolled the page ~700 px when scripts set sticky/track heights after paint (reload mid-page, or scrolling in the first second). Fixed with overflow-anchor: none on .ag under (pointer: coarse).
- Layout writes (sticky, top, track heights) happen at mount; only animations wait behind afterOpening (touch.ts), which also opens on the first scroll.

In the code: src/components/agents/touch.ts, agents.css (@media (pointer: coarse)), files-title.tsx, note-to-brief.tsx, linear-to-board.tsx, file-to-doc.tsx, ok-to-path.tsx, sessions-log.tsx.
