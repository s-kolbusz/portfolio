---
title: "On the agents page rule 4 tells the sessions rule with two agent chats and real token numbers, not with the liquid drop"
author: Sebastian
date: 2026-12-02
branch: redesign/decyzje
cost: { minutes: 1, tokens: 1795 }
id: l-ee151022
scope: repo
status: active
src: agent
touches:
  - src/components/agents/sessions-drop.tsx
---

## Decided
2026-12-02, owner: the drop in rule 4 ("One session, one topic, one agent") is decoration borrowed from the home hero and tells nothing ("nie ma żadnego storytellingu… próba wykorzystania pomysłu z hero… żeby zrobić wrażenie"). Direction agreed in principle: two agent conversations side by side, the main one and a side one, driven by the scroll.
Numbers must be real (owner's correction): the main session sits around 120-180k tokens, not 12k; each side session uses 200-300k. Five tasks done one after another in one session would take about 1M tokens, or need starting over and re-explaining each time. The point of the rule: the main session stays light but knows the project, what each task session returned and any findings, so the work goes on without repeating context or handing over by hand.

## Tried and ruled out
- 2026-12-02 rebuild of the drop motion (shorter 260svh track, no brake, scroll as clock, spring per small drop): owner "jest okropnie". Tuning the physics cannot fix motion that carries no meaning.

## Watch out
Do not reuse the hero liquid in a rule because it impresses; each rule is told with its own real material (paper note in 3, Linear in 5, chats in 4).

In the code: src/components/agents/sessions-drop.tsx (to be replaced), agents.css (.ag-r4), agents-page.tsx, handoffs note-to-brief.tsx (3->4) and file-to-doc.tsx (4->5).
