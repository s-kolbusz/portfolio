---
title: "Arriving through a door on About, the title's words fly one by one; a framed card keeps its frame while it grows"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 4, tokens: 46661 }
id: l-fc6cd8f4
scope: repo
status: active
src: agent
---

## Decided
On 2026-12-06 the owner was furious that going through the door to About made the text blink. The cause: About's title is not `.sp-open h1`. It is an inline h1 that flows into the paragraph after it ("Nie wierzę na słowo. Zakopane. …"), so the arrival never found it. The card's words vanished with the veil, and the title rose again from nothing.

The fix has three parts:
- The title marks itself with `data-door-title`.
- An inline title has no box to move, so each word mask flies on its own from where that word stood on the card. Word positions are taken with a Range when going through and stored in sessionStorage.
- The words move across before they move down: by 0.4 of the flight they are in their places along the line but still on the card's lines. When the card shows the question on two lines and the title on one, this keeps "na" from running into "wierzę".

## Watch out
A paper card on paper loses its edge the moment the paper veil covers it. A card with a border now gets a frame in the veil that opens with it, with the same time and curve.

Any page whose opening title is not `.sp-open h1` must add `data-door-title`. Its words must not rise once the title is marked `data-arrived`.

In the code: door.tsx goThrough (words[], .sp-door__frame) and DoorArrival (inline branch); subpage.css .sp-door__frame; about-page.tsx h1 data-door-title; about.css .ab-para__t[data-arrived].
