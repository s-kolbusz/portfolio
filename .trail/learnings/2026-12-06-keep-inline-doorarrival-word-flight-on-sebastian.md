---
title: Keep inline DoorArrival word flight on one continuous ease curve
author: Sebastian
date: 2026-12-06
branch: feat/ready2order-page
id: l-6519e208
scope: repo
status: active
src: agent
touches:
  - src/components/subpage/door.tsx
  - src/components/about/about.css
---

In DoorArrival (door.tsx), a 3-keyframe path (0 -> 0.4 -> 1) with WAAPI options.easing re-applies easing per segment, causing words flying onto /about to brake hard mid-air, turn 90 degrees, and collide with descenders while about.css's body wave started underneath. Sampled bezierEase(0.36, 0.04, 0.18, 1) across 24 linear keyframes with 40ms reading-order stagger, fill: 'backwards', a downward quadratic bow (rowsUp * m.height * 0.55) only for words climbing rows, and --ab-wave-offset: 0.35s on .ab-open:has(.ab-para__t[data-arrived]).
