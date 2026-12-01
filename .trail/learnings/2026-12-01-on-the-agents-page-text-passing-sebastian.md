---
title: "On the agents page, text passing under the command line slides under a visible strip; when Done starts moving the ink under it equals the gap above"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 23, tokens: 395391 }
id: l-3df8b68c
scope: repo
status: active
src: agent
touches:
  - src/components/ui/site-nav/site-nav.css
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/agents/scroll-back.tsx
  - src/components/agents/ok-to-path.tsx
---

## Decided
- 2026-12-01: text scrolling up under "ja › sprawdzam" slides under the command line, which is now a visible terminal row (a shade lighter than the ink) and darkens to the ink as the list settles. Owner: "tak wygląda ok".
- Handoff 1 -> 2: at the moment the note goes and "Gotowe" starts to move (the pin's release), the ink under the word, down to rule 2's paper, must be as tall as the ink above it, up to the "Wygląd i ruch…" paper. The paper's overlap with the run is computed from the font's glyph bounds, not a fixed svh.
- Text must never be cut by masks: every mask on the page leaves room for accents and tails.

## Tried and ruled out
- Whole lines vanishing when they touch the command line (terminal scrollback): owner said it looked like the page stuttering, and lines in different columns vanished at different heights.
- Lengthening rule 1's track so the paper comes only after the run ends: owner wanted the gap balanced at that moment, not a different timing ("wygląda niemal identycznie").

## Watch out
- Fixed margins (-14svh / -20svh) put the paper 137 px under the word on a 2000x882 screen while the gap above was 47 px; only a measured overlap stays balanced on every size.
- Progress already spreads `...rest` props; a prop named `rest` collides.

In the code: ok-to-path.tsx measure() sets r2.style.marginTop from glyphs(from) and .ag-me's untransformed bottom, start = release; open-to-run.tsx writes --strip; agents.css .ag-cmdline background, .ag-type overflow-x clip, .ag-note__in insets -0.4em, reveal insets -0.5em; subpage.css .sp-word padding 0.3em/0.08em with negative margins, hidden state translateY(calc(100% + 0.4em)).
