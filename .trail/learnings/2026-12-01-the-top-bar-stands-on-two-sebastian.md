---
title: The top bar stands on two framed plates instead of a paper fog; hiding the bar on scroll was rejected
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 63, tokens: 324023 }
id: l-b94066d7
scope: repo
status: active
src: agent
touches:
  - src/components/ui/site-nav/site-nav.css
---

## Decided
2026-12-01, owner: the soft paper gradient under the site bar (a lighter fog band over beige, headings fading into it) is gone. Where the bar crosses page text it stands on two hard-edged plates: SK + CENNIK + KONTAKT as one plate on the left, the where-you-are scale + MENU on the right. Paper with a 1.5px ink frame; over ink parts the whole plate switches at once to ink with a light frame. Square corners: the site is hard-edged (Mattone, hard cuts), rounded pills read as sugary app UI. CENNIK and KONTAKT must stay in the bar (also on phones, beside SK).

## Tried and ruled out
- Bar hiding on scroll down, back on scroll up, on a solid band: owner called it dumb, dated, and a source of mobile Safari problems that makes the site harder to use.
- Fable board (edge line with the scale, many small plates, bar moved into the margins): none convinced; many small plates let heading fragments poke out between them and merge into a band on phones.
- Dark (ink) plates over paper: they merge with the black giant headings passing under them.

## Watch out
- The plates must not change `.site-bar`'s offsetHeight (about/stop.tsx and agents/open-to-run.tsx measure it): they overhang an item height of 19px (17px on phones) with equal negative block margins, and the overhang must be a whole pixel (plate 39/35px) or the frame blurs.
- Words must not move when the plates appear: padding plus an equal negative inline margin.
- Lenis ignores window.scrollTo in checks; scroll with wheel events to reach a frame.

In the code: website/src/components/ui/site-nav/site-nav.css (the plate block after `.site-bar[data-menu='closing']`, and the phone block).
