---
title: "Section motion on the aspect page: each section gets its own move, chosen from what it says"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 16, tokens: 133113 }
id: l-8fab8d0c
scope: repo
status: active
src: agent
---

## Decided
The owner rejected one line-rise for everything below the demo ("turbo boring, puts the reader to sleep"). Each section now has its own timed move, picked from its content, one lead per screen, with tempo contrast (headings slow, body quick):
- Zakofy: the text waits until the demo's photo has landed on the banner (the flight marks the section data-landed).
- Decisions: pictures open from a 9:16 phone crop to their full frame (the plugin's own subject); code types itself out.
- Install: the command types with a caret, then the copy button fills with ink.
- Releases: a timeline line runs down and each release snaps in as it is reached.
- FAQ: questions land hard; answers are wiped in after them, line by line.
All are triggered and time-based (iOS Safari rule); nothing follows the scroll per frame.

## Watch out
- `[data-moving] .apx-rel ...` never matched: data-moving sits on the section that is itself .apx-rel. Use `.apx-rel[data-moving]`.
- A typing block stopped mid-way must resolve its promise, or every later block queued in that row never types and stays transparent for good.
- The observer's root reaches 100000px up the page, so a jump that skips a section (anchor link) still marks it in; plain -8% margins left skipped lines hidden forever.

In the code: aspect-motion.tsx (PASSED rootMargin, Typer queue with `free`), origin-flight.tsx (data-wait, data-landed), aspect.css.
