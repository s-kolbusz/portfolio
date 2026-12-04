---
title: "Act 4 close: the price part must stay light; lists of what each offer covers made it a wall of text"
author: Sebastian
date: 2026-11-21
branch: redesign/decyzje
cost: { minutes: 29, tokens: 106536 }
id: l-f5007045
scope: repo
status: active
src: agent
touches:
  - public/fonts/boska/Boska-MediumItalic.woff2
  - public/fonts/boska/LICENSE.txt
  - public/images/act4/piczura-dubai-0.webp
  - public/images/act4/piczura-dubai-1.webp
  - public/images/act4/piczura-dubai-2.webp
  - public/video/act4/piczura-jelenie.jpg
  - public/video/act4/piczura-jelenie.mp4
  - public/video/act4/piczura-miasto.jpg
  - public/video/act4/piczura-miasto.mp4
  - public/video/act4/piczura-verdi.jpg
---

## Decided
On 2026-11-22 the owner rejected the close's price part once each offer showed its "covers" list, VAT notes and small print: "I say it's heavy and you push even more text, with no breathing room, no idea, no visual rest for people who think in images; instant cognitive overload; gaping white holes mixed with dense text." The stronypodhale.pl part (dark green, uncovered by the kolbusz sheet sliding up, both price lists on one screen) is accepted and stays.

## Tried and ruled out
- The liquid as a control (marker, slider knob, a level to pull) and as a flood: artificial on the page every time.
- A seal drop that does nothing: "unnecessary".
- Giant one-at-a-time prices: read as a bill, scare people off.
- Adding the Codex "covers" lists, vatNet/vatGross, travel and careNote under each offer to make it "inviting": made it heavier.

## Watch out
"Heavy" from this owner means less text and more visual rest, never more explanation. Before building the price part again, show one still for approval. Facts settled the same day: contract net + VAT, other offers gross (private buyers possible), English all net with EU reverse charge, basic maintenance (monitoring, critical fixes, 2 h a month) included in app and creative site, extra billed hourly; contract remote preferred, hybrid with travel costs agreed separately.

In the code: src/components/sections/how-i-work-end.tsx/.css; keys under howIWork.estimate (covers, vatNet, vatGross, vatEu, travel, careNote, care).
