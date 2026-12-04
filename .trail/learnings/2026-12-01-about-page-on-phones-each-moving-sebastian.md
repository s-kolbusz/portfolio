---
title: "About page on phones: each moving thing runs on its own view of the scroll, the text rises in CSS, and nothing is timed in page positions"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 13, tokens: 698813 }
id: l-d4ec6485
scope: repo
status: active
replaces: l-8df78267
src: agent
touches:
  - src/components/about/stop.tsx
---

## Decided
On 2026-12-01, after holds failed on the owner's iPhone, the About page on phones (no stop) does not time any step against the page's scroll. Each flight runs as a WAAPI animation on a ViewTimeline of its own subject, between view ranges such as 'cover 18%' to 'cover 66%'. The fence goes from its pill to the house under the heading. Home's screen opens out of a bare capsule, then the apps gather. The printer slice flies from the heading pill to the photo under the heading, opens, and the view moves in on the head. The cars window opens out of its pill, then the rows scroll. The project doors come down to their names. The text, the names' wiring, the decision and the price keep their CSS view-timeline rises (`[data-ab-phone]` exempts them from the story's off switch). The story's order is the column's order. Wider screens are unchanged (stops, page timeline).

## Tried and ruled out
- Holds made by moving the page with a translate animation: it trembled on the iPhone, because there the scroll runs apart from the animation.
- Holds in nested page-sized sticky layers: the page never finished rendering on the iPhone, most likely 18 copies of a 12-screen page in memory.
- Steps timed in page positions on phones: the iPhone's bar changes the screen height while scrolling, so everything was measured again, restarted, and waited hidden on the screen.

## Watch out
- Check phone motion in Playwright's WebKit (webkit-2336, the same engine as iOS 26 Safari), not only in Chromium. Chromium hid every one of these failures.
- Ignore resizes that only change the height on touch screens (onResize).

In the code: src/components/about/stop.tsx (viewAnim, onResize, pageTimeline), pill-opens.tsx, home-story.tsx (phone()), print-opens.tsx (zoom/play shared with wider screens), part-story.tsx (along()), about.css (:not([data-ab-phone]) off switch; phone order for the printer, cars and Home).
