---
title: Measure clip-path origins with offset layout instead of getBoundingClientRect
author: Sebastian
date: 2026-12-06
branch: feat/ready2order-page
id: l-6bbf27d9
scope: repo
status: active
src: agent
---

In ready2order-motion.tsx, subpage.css's sp-swell mount animation starts .sp-open__obj at scale(0.55), which poisons getBoundingClientRect() during initial build() and caused T2 clip-path origins to start misaligned. Switched boxIn() to walk offsetLeft/offsetTop + offsetWidth/offsetHeight relative to .r2op-theater__stage so clip-path origins are measured transform-free.
