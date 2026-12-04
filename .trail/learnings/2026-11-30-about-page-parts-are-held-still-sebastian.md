---
title: "About page parts are held still while the scroll plays their steps one at a time; text inside a held part rises on the page's scroll, not on its own view"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 1, tokens: 1968 }
id: l-16e7899a
scope: repo
status: active
src: agent
touches:
  - src/components/about/about.css
---

## Decided
On 2026-11-30 the owner approved a timeline for the About ("Kim jestem") page: in every part only one thing moves at a time, in the order heading, proof out of the pill, story, thing, decision, with calm stretches between parts. Measured at 1440: Home crammed six motions into 1.3 screens of scroll and needed about 2.3, so on wider screens each part is held still (a sticky stage in a wrapper made taller by the stop's length) while the scroll plays its steps both ways. Home is built first. The energy screen now opens from a capsule in its own place on all widths: by the time the story is told the heading's capsule is off screen, and two flights at once fought for attention. The screen's and the drone photo's constant drift and the dashboard's fade-in were removed.

## Watch out
- Chrome stretches a CSS view timeline whose subject sits inside a sticky element over the whole stuck stretch: heading words with `cover 8% cover 32%` rose about 0.35 screens late and slowly. Inside a held stage, drive text with WAAPI on the document ScrollTimeline (riseLines) and switch the CSS animation off.
- Positions inside a held stage must be taken as the layout puts them (pageY subtracts the stage's current stick), or flights computed mid-stop start in the wrong place.
- The stage's top is measured against the site bar's height, which arrives after first paint; measure again later or the heading sits under the bar.
- On phones the Printer heading still starts rising while Home's screen, apps and decision play: fix that boundary in the Printer step.

In the code: src/components/about/stop.tsx (Stop, readStop, pageY, riseLines; LEN 1.1 screens); src/components/about/home-story.tsx (TEXT_AT 0.22, SCREEN_AT 0.5, SCREEN 0.16, APPS 0.24 of the stop; phones PHONE_AT 0.7); src/components/about/pill-opens.tsx (fence leaves once the heading stands, home at 0.28 of the stop); src/components/about/about.css data-ab-stop / data-ab-story. Plan: side-session notes kim-ruch-os-czasu.md.
