---
title: "On touch screens the agents page holds nothing: every rule plays on its own view of the scroll, like the About page"
author: Sebastian
date: 2026-12-03
branch: redesign/decyzje
cost: { minutes: 4, tokens: 30032 }
id: l-85098f4c
scope: repo
status: active
src: agent
touches:
  - src/components/agents/sessions-log.tsx
---

## Decided
On 2026-12-03 the owner approved rebuilding the agents page's motion on touch screens (`pointer: coarse`, phones and iPad) the way the About page was rebuilt on 2026-12-01. The page scrolls normally: no rule is pinned, no copy is fixed above the page, nothing is timed in page pixels. Each rule's steps run as animations on a ViewTimeline of their own element. Handoffs 3->4, 4->5 and 5->6 became edits in place (the sheet is rewritten where it lies), because on a phone the source and target are 800-1000 px of other text apart and a flight without a hold would be a scroll-linked counter-transform. Desktop (pointer: fine) keeps the pinned version, pixel-identical.

## Tried and ruled out
- Moving parts of rule 1's motion to scroll-driven CSS while keeping the pin and the fixed copies (2026-12-02/03): still trembled on the owner's iPhone and iPad, because the construction stayed.
- Checking with scrollTo jumps in Playwright WebKit: it does not show the tremble a finger scroll causes on a real iPhone.

## Watch out
- Rule 4 on touch still updates text from a script each frame (reading the view animation's progress); never read layout there. The summary card's room is sized by a ResizeObserver, not per frame.
- Earlier phone fixes in file-to-doc.tsx and linear-to-board.tsx (width <= 700 branches) are now reached only by narrow desktop windows; touch exits before them.

In the code: src/components/agents/touch.ts (helpers), progress.tsx, open-to-run.tsx, ok-to-path.tsx, files-title.tsx, note-to-brief.tsx, sessions-log.tsx, file-to-doc.tsx, linear-to-board.tsx; agents.css pins gated with `and (not (pointer: coarse))`.
