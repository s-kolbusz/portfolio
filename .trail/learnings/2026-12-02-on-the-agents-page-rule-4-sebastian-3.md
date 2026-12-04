---
title: "On the agents page rule 4 is two agent conversations whose scroll position is the only clock, with the handoffs tied to the brief and the summary card"
author: Sebastian
date: 2026-12-02
branch: redesign/decyzje
cost: { minutes: 15, tokens: 165211 }
id: l-e408b0cf
scope: repo
status: active
replaces: l-9be0d628
src: agent
touches:
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/ui/site-nav/stops.ts
  - src/components/ui/smooth-scroller.tsx
  - src/components/agents/sessions-log.tsx
  - src/components/agents/file-to-doc.tsx
---

## Decided
2026-12-02: rule 4 ("One session, one topic, one agent") no longer uses the liquid drop. The pinned screen (track 320svh, no wheel brake) shows the main session (thread, ~148k -> 172k tokens, each task's result comes back as one paper card, newest whole, older as one line), the task's own session (brief on top, log one tool call a line, its own counter), and a bar adding up the five task sessions (240+210+190+180+180 = ~1M, "if all five tasks ran in one session"). Every value is a function of the pinned-scroll progress p: no timers, no speed cap, plays both ways at scroll speed. The three notes come one at a time under the title.

## Tried and ruled out
- The drop with a play-head capped at 1.2 steps/s: the owner found it robotic, far too long, deaf to scroll speed. A rebuild with springs and a scroll clock was also rejected ("jest okropnie"): the drop carried no meaning.
- Codex proposed changing r4.file and r4.brief and the bar label to "total for all five tasks": kept the old ones (brief and file are shared with handoffs 3->4 and 4->5; the label must state the one-session comparison).

## Watch out
- Handoff 3->4 lands on .ag-r4__brief (inside the main chat); on the first task the brief FLIPs over to the side session's top (data-ask=0) and data-took hides the original.
- Handoff 4->5 takes .ag-r4__stack[data-stack="1"]: it must stay a direct child of the stage (offsetParent), placed under the thread's summary line and clamped to the thread's foot.
- Thread and log trimming (whole lines, data-off) costs a reflow per row: it runs only when the visible rows change. Unpinned, nothing is trimmed and the plate grows to fit.

In the code: src/components/agents/sessions-log.tsx (SPANS, SUMMARY, NOTES_AT, MAIN_K, CARD_K, place()), agents.css (.ag-r4__*), agents-page.tsx, i18n r4.chat and r4.tasks.
