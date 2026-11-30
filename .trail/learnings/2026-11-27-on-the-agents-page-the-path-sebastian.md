---
title: "On the agents page the path rule marks the word being read by size, not only by colour, and rule 5's unreadable half shows the agent getting an empty answer"
author: Sebastian
date: 2026-11-27
branch: redesign/decyzje
cost: { minutes: 19, tokens: 341605 }
id: l-fdf74136
scope: repo
status: active
src: agent
touches:
  - src/components/agents/agents-page.tsx
  - src/components/agents/agents.css
---

## Decided
On 2026-11-27, polishing "Jak pracuję z agentami" rule by rule:
- Rule 5 (tools): the "no read access" half is no longer an empty sheet. The agent opens the same "Project strategy" document, gets "content: 0 characters", and only then does the Linear half slide in and fill. Owner: "Tak, dalej".
- Rule 2 (path): each step's note hangs right after its word (not at the far right edge), darkens with its word and settles back to grey. When asked what should change about the active word, the owner picked "active word bigger": the word being read grows and pushes its neighbours apart, the rest sit about a sixth smaller. Not yet approved as final.

## Tried and ruled out
- Rule 2 notes at the right edge of the screen: ~900 px from their word, read as stray captions.
- A thin divider line beside each note: dropped before showing (the owner rejects decorative strokes).
- Only widening the dark zone and adding row spacing: the owner still asked for more; the size change was the missing piece.

## Watch out
The active word grows by changing font-size on scroll, which reflows layout every frame. Smooth in the test browser; not checked on the owner's iPhone. If it stutters there, switch to a transform-based scale.

In the code: src/components/agents/agents.css (.ag-path li --w plateau ±0.3, padding-block; .ag-path__w font-size × (0.84 + 0.24·--w), phone 10.4vw × (0.86 + 0.14·--w); .ag-path__n colour follows --w; .ag-try, .ag-void for rule 5), src/components/agents/agents-page.tsx (rule 5 plane half), messages agentsPage.r5.plane_ask / plane_got in src/i18n/messages/{pl,en}.json.
