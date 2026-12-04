---
title: "About page motion: each kind of text has one consistent rise on the scroll, and every part tells claim, proof, story, thing, decision in that order"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 1, tokens: 1517 }
id: l-7c961f83
scope: repo
status: active
src: agent
---

## Decided
On 2026-11-30 the owner said the About ("Kim jestem") page had no single system: the first screen's title rose word by word while the facts faded and darkened, most text below did not move at all, and small effects were scattered. He did not want every text moved the same predictable way, but one text (say a multi-line heading) must move consistently, never piece by piece at random; everything follows the scroll both ways; the other animations stay but must tell one story. This replaces the 2026-11-29 rule of uncovering text under a soft mask edge.

Built: every word sits in its own mask and rises out of its own line. The first screen is one sentence, so title and facts come in as one time-based wave word after word, and each pill opens when the wave reaches it (the only motion that plays by itself). Below it the motion is pure CSS on each word's own view timeline, so the words of a line move together and lines follow top-down: headings over a short stretch, paragraphs and captions over a longer, calmer one, decisions as one block last. Each part keeps the order claim (heading) -> proof out of the pill -> story -> the thing in motion (tiles, print, readout, doors) -> decision.

## Tried and ruled out
- One identical motion for all text on the page: the owner rejected it as killing creativity with repetition.
- Uncovering text with a gradient mask edge: rejected on 2026-11-29 as "a joke".

## Watch out
- Punctuation right after a tag or a pill becomes its own mask; two inline-blocks allow a line break, so rise() puts a word joiner (U+2060) before it.
- The rise starts at translateY(135%), not 110%: the mask keeps room for accents and descenders, and at 110% the tops of letters peeked out.
- The fence photo must not show on its pill while the heading still rises: the pill keeps its own background until the flight starts, then a WAAPI animation empties it in the same frame the flying photo appears. Its CSS must not use !important on background, or the animation cannot override it.
- PillOpens measures the pill minus its parent's current rise (DOMMatrix m42), because the pill is transformed while it rises.

In the code:
website/src/components/about/rise.tsx: rise(), Piece, Wave.
website/src/components/about/about.css: .ab-w, ab-rise, "one motion per text", ranges entry 0% cover 16% / 26%, .ab-dec__in entry 40% cover 30%.
website/src/components/about/pill-opens.tsx: LOW 0.76, LAND 0.46, emptied.
