---
title: "On the aspect page, a grid row reveals column by column and a reveal wrapper needs min-width 0"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 7, tokens: 107148 }
id: l-bca4a96c
scope: repo
status: active
src: agent
---

## Decided
The line reveal wraps a piece of text in its own window. A list row laid out as a grid or flex (the release history: version, date, line) is not wrapped whole; each of its children becomes its own piece. Wrapping the whole row put every column into one grid cell and the row collapsed. Code blocks split on their own line breaks, one window a line, so they cascade and still scroll sideways.

## Watch out
A plain div added only to carry `data-rise` (the picture-style rise) becomes the grid item instead of what it wraps, and a grid item's default min-width is auto. Around the one-line copy command this pushed the whole install column past the phone's edge. The wrapper needs `min-width: 0` like the element it wraps.

In the code: aspect-motion.tsx (`pieces` flatMap on display grid/flex, `code` pre split), aspect.css (`.apx-install__text > [data-rise]` in the min-width list).
