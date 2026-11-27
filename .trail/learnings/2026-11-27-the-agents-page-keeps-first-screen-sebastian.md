---
title: "The agents page keeps first screen C, plays the sessions drop on its own clock, and moves its text in reading order"
author: Sebastian
date: 2026-11-27
branch: redesign/decyzje
cost: { minutes: 31, tokens: 396445 }
id: l-ea2ec498
scope: repo
status: active
src: agent
touches:
  - src/components/agents/sessions-drop.tsx
  - src/i18n/v2-pages.ts
---

## Decided
On 2026-11-27 the owner built up "Jak pracuję z agentami" (How I work with agents) under /v2 as a draft that still needs a lot of polish:
- First screen is Fable's direction C: full-width bands like the run of rule 1; the agent's "done" on ink is struck, my "checking" sits on a paper band (the active row, inverted). The paper slides in on entry and slides off to the left as the screen leaves; the same paper comes back at the end of the run ("I judge look and motion myself").
- Rule 4 (one session, one topic, one agent) plays on its own clock while the plate is on screen, not on the scroll: a small drop leaves the big one carrying a "brief" slip, works at its job, comes back carrying "a file and a few sentences", which lands on a stack. The big drop is labelled "the session that keeps the direction".
- The tool the agent could not read is not named (the owner only tested it once); its half is "No read access".
- Choreography (Fable's plan): scroll-driven plates stay; read text comes in once in reading order (headings rise out of their line, blocks are written in from the top, the note is laid down); edges are made by the material (paper slides under the pinned "Done", paper warms into rule 3, the note lags as rule 3 leaves, the ink of rule 6 comes in as a half and widens).

## Tried and ruled out
- Rule 4 driven by the scroll position (pinned track, drops split as you scroll): at a normal fast scroll the idea could not be seen or understood.
- A first screen with the prompt set huge along the bottom edge (see the earlier learning): worse.
- Widening rule 6 by clipping the section itself: it cut the text mid-word; the ink is now its own layer (::before).

## Watch out
- clip-path only animates between two insets: a reveal whose shown state is "none" jumps instead of moving.
- The liquid stage uses only the committed drops-stage options (paper, groups, targets); the uncommitted world/clear/grain options in drops-stage.ts belong to another session.
- All copy is still stand-ins from the approved facts; real copy goes through Codex.

In the code: src/components/agents/agents-page.tsx (AgentsOpen = first screen C), agents.css (reveal variants rise/write/drop, edges ag-lag, ag-widen), progress.tsx (--p per plate), sessions-drop.tsx (ROUND 11 s, TRIPS, STACK 3), dark-bar.tsx (bar light over [data-dark]); route src/app/v2/[locale]/agents/page.tsx; messages agentsPage.* in src/i18n/messages/{pl,en}.json; '/agents' in src/i18n/v2-pages.ts.
