---
title: "On the agents page every scroll script times its motion against the small screen height, not innerHeight, so the iPhone's bar no longer makes the holds jump"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 8, tokens: 129409 }
id: l-ef349bfa
scope: repo
status: active
src: agent
touches:
  - src/components/agents/screen.ts
---

## Decided
2026-12-01, the owner saw the agents page ("Jak pracuję z agentami") tremble and jump on his iPhone where content is held. The layout is sized in svh (rule 1's pinned screen is 100svh on a 330svh track), but every scroll script measured with `window.innerHeight`, which on iOS grows and shrinks with the browser's bar while scrolling. With the bar hidden (innerHeight +80 px, svh unchanged) rule 1's lifted paper jumped from scale 2.75 to 1.35, the session note jumped 183 px, and "Gotowe" and the command line changed size mid-flight. All of them now read one height, the small viewport, measured from a 100svh probe (`screenH()`). Resizes that only change the height are ignored on touch screens, so the liquid drop in rule 4 is no longer restarted by the bar.

## Watch out
- Emulate the iPhone bar in Playwright by overriding `innerHeight` and firing resize and scroll. `setViewportSize` also changes svh, so it hides this kind of bug.
- The handoff scripts still write font size, padding and width on every frame while they fly (open-to-run, ok-to-path, note-to-brief). If the owner still sees stutter in flight (not at holds), turning those into transforms is the next step.

In the code: src/components/agents/screen.ts (screenH), progress.tsx, open-to-run.tsx, ok-to-path.tsx, note-to-brief.tsx (vh = screenH(), onResize from about/stop.tsx), sessions-drop.tsx (onResize instead of every resize).
