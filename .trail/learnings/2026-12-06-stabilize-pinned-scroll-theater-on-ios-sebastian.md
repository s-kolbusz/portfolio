---
title: Stabilize pinned scroll theater on iOS Safari
author: Sebastian
date: 2026-12-06
branch: feat/ready2order-page
id: l-bca58742
scope: repo
status: active
src: agent
---

Fixed scroll jitter on iOS/iPad Safari in .r2op-theater: max-height breakpoints, 100svh sticky heights, ResizeObserver(document.body) rebuilds, sticky-release loops, and scroll-time data-dark DOM writes shook whenever Safari hid or showed its navigation bar. Replaced them with 100lvh on .r2op-theater__stage and .r2op-layer plus calc(100lvh - 100svh + ...) bottom padding, continuous svh-clamped typography/spacing, touch rebuilds only on width/orientation change or document.fonts.ready, static .r2op-band spans for DarkBar, and overflow-x: visible plus overflow-anchor: none under @media (pointer: coarse).
