---
title: "The top bar's progress and MENU are one button, and Prices/Contact sit beside SK so they never shift"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 8, tokens: 191979 }
id: l-df8a0bbc
scope: repo
status: active
src: agent
touches:
  - src/components/ui/site-nav/site-nav.css
  - src/components/ui/site-nav/site-nav.tsx
  - src/components/agents/scroll-back.tsx
---

## Decided
On 2026-12-01 the owner said the progress and MENU, as two separate targets that both opened the menu, felt wrong: he always clicked the progress. They are now one button (number, part name, tick scale, then the word) with one hit area. The custom cursor ring wraps an element's whole box exactly where the focus ring sits, so one box gives one identical ring for hover and Tab. The a11y tree shows one button named "Menu" because the progress part is aria-hidden.
Prices and Contact moved beside SK on desktop (owner's choice). Phones are unchanged: the progress is hidden there, so the words stay next to MENU.

## Tried and ruled out
Prices/Contact placed right before the combined button: the part name changes length while scrolling (up to "Jak pracuję z agentami · Kontakt"), so the words slid sideways. Centering them in the bar collides with the longest names at 1440.

## Watch out
While the menu is open the progress is display:none, not just transparent. Otherwise the hover ring around ZAMKNIJ wraps the invisible progress too. It fades back in through @starting-style.
The liquid opens and drains from the word's own box (wordRef), not from the centre of the now-wide button.
The tilt button in the liquid hero lines up with the button's right edge, which did not move.

In the code: website/src/components/ui/site-nav/site-nav.tsx (button .site-bar__toggle holds .site-bar__where and .site-bar__toggle-wrap; nav .site-bar__short is a direct child of the header after SK), site-nav.css (.site-bar__short margin: 0 auto 0 var(--sys-s5); phone: margin 0 s3 0 auto). Commit c139a730.
