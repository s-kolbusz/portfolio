---
title: "On the agents page rule 4 is a pinned screen whose scroll plays the drop's story one event at a time, through a play-head with a speed cap"
author: Sebastian
date: 2026-12-02
branch: redesign/decyzje
cost: { minutes: 46, tokens: 724087 }
id: l-9be0d628
scope: repo
status: active
src: agent
touches:
  - src/components/agents/sessions-drop.tsx
  - src/components/agents/agents.css
  - src/components/agents/file-to-doc.tsx
  - src/components/agents/note-to-brief.tsx
---

## Decided
2026-12-02, owner ("jest super, przejście do 5 też wygląda solidnie"): rule 4 ("One session, one topic, one agent") is pinned (track 550svh) and the scroll tells it in order, motion in one place at a time: a small drop takes the brief that landed from rule 3 (it folds into a strip on the drop), carries it to "one subpage" (caption typed as it sets off, green underline while it works), the strip is retyped into "a file and a few sentences" and lands on a stack; only then is the first paragraph written under the title. Second round: the big drop writes the next brief itself. The three paragraphs moved into the pinned screen (desktop: a column under the title; phone: one at a time, the next pushes the one before up under the title with a hard edge). Handoff 4 -> 5: the top file stays on screen when the pin lets go, goes over to the Linear half and is retyped into "Project strategy", which stays there as a paper tab.

## Tried and ruled out
- 2026-11-27 the scroll-driven drop was dropped because a fast scroll skipped it. What fixed that now: a play-head that follows the scroll but never faster than PACE (1.2 steps/s), so every stop is passed in order; plus a 0.7 wheel brake on the track.
- PACE 1.6 with 0.6-step trips: the small drop's liquid tore into beads on the way.

## Watch out
- The pin is decided in JS from screenH() >= 620 (hysteresis 600) and set as data-pin / data-play; a min-height media query flips with the iPhone bar. Below it (iPhone SE) or with reduced motion the plate stands in its end state.
- The brief that 3 -> 4 lands on sits inside the sticky stage: measure it corrected by the stage's offset from its track. note-to-brief must decide "flying" from the rounded progress, or a scroll resting a hair short of the end leaves rule 4 waiting forever.
- When the plate leaves the screen, commit the play-head to the scroll position, or the file for 4 -> 5 launches from an empty stack.

In the code: src/components/agents/sessions-drop.tsx (SEGMENTS, PACE, at(), ride(), mode()), file-to-doc.tsx, note-to-brief.tsx (B.y sticky offset, rounded t), agents.css (.ag-r4__track[data-pin], .ag-r4__lead/.ag-r4__notes/.ag-r4__reel, .ag-r4__strip, .ag-split__linear h4.ag-r5__file, .ag-file), agents-page.tsx.
