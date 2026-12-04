---
title: "Scroll-driven animations on a pseudo-element do not apply in Chrome, so animated rules and lines need a real element"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 29, tokens: 254083 }
id: l-19d4111e
scope: repo
status: active
src: agent
touches:
  - src/components/about/about-page.tsx
  - src/components/about/about.css
---

## Decided
On 2026-11-30 the owner asked for the rules between the About page projects to be drawn from opposite sides as the first project comes in, instead of hanging there empty. They are now real spans that grow from zero width on the page's scroll; without the story running they stay hidden and the plain borders show.

## Tried and ruled out
- Animating the line on the list item's ::before with element.animate(..., { pseudoElement: '::before', timeline: ScrollTimeline }): Chrome created the animation but the pseudo-element's computed scale stayed `none`, so the lines stood full width the whole time.

## Watch out
- The lint failure in the same step was only import order (perfectionist); nothing to learn there.

In the code: src/components/about/part-story.tsx (work branch, LINES / PHONE_LINES), src/components/about/about-page.tsx (span.ab-job__rule in each .ab-job), src/components/about/about.css (.ab-path[data-ab-story] .ab-job__rule, even rows grow from the right).
