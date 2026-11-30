---
title: "On the agents page the path rule marks the word being read by colour and a longer dark stretch, not by size; rule 5's unreadable half shows the agent getting a…"
author: Sebastian
date: 2026-11-27
branch: redesign/decyzje
cost: { minutes: 1, tokens: 1414 }
id: l-ec7b10c0
scope: repo
status: active
replaces: l-fdf74136
src: agent
touches:
  - src/components/agents/agents.css
---

## Decided
2026-11-27, "Jak pracuję z agentami":
- Rule 5: the "no read access" half shows the agent opening the same "Project strategy" doc and getting "content: 0 characters" before the Linear half slides in. Approved.
- Rule 2: each note hangs right after its word, darkens with it and goes back to grey; more space between words; the word stays fully dark for a longer stretch of scroll.

## Tried and ruled out
- Notes at the far right edge: read as stray captions.
- Growing the active word (font-size following the reading line): the owner tried it and said no ("Jednak bez powiększania").
- A thin divider beside each note: dropped as decoration.

In the code: src/components/agents/agents.css (.ag-path li --w plateau ±0.3, padding-block; .ag-path__n colour follows --w; .ag-try/.ag-void for rule 5), agents-page.tsx, agentsPage.r5.plane_ask/plane_got in messages.
