---
title: "On a phone the code under a decision scene gets its own stretch of scroll, not the scene's"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 16, tokens: 164183 }
id: l-9bd6f5e6
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/decision-scenes.tsx
---

## Decided
From 900px the decision scenes sit beside their code and the code is sticky, so the code types in the first 15% of the scene's scroll range and the code highlight follows the scene's keyframes. Below 900px the code is stacked under the scene: tied to the scene's range it typed and highlighted while still off screen. There the code uses the ordinary typing range from its own position, and the highlight gets a range from the code block's page top (top - 0.5 screen to top + 0.1 screen).

## Watch out
The sticky scene and code together must fit a short laptop screen: the scenes are capped at 42vh wide (they are square).

In the code: aspect-motion.tsx `wide` in build(); aspect.css `.apx-focal`/`.apx-zone` width min(100%, …, 42vh).
