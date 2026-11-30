---
title: "About page motion follows direction A: each heading pill opens into its full proof as you scroll, starting with the fence"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 30, tokens: 272045 }
id: l-2705ff9e
scope: repo
status: active
src: agent
touches:
  - src/components/about/pill-opens.tsx
---

## Decided
On 2026-11-29 the owner picked Fable's direction A ("Pigułka to dowód") for the About ("Kim jestem") scroll choreography over C ("Pod spodem", sheets uncovering proofs) and B ("Próba i wynik", pinned test screens), saying A looks far more interesting on the boards. Text never "enters"; only objects move. Each photo pill in a heading is the proof in miniature: the scroll takes it out of the sentence (an empty capsule stays) and opens it to full size, and scrolling up puts it back. Built one step at a time, the fence first, checked before the rest: printer grows in layer steps, readout grows into a window, project pills slide aside like doors, energy pill opens into the Home Assistant screen.

## Tried and ruled out
On phones the fence strip (2000x570) opened to a 390x111 band, too thin to read as a reveal; phones get the whole front photo of the house (3:2) instead, with the pill's crop located inside it.

## Watch out
- The photo must start exactly on the pill (place, size, -2deg tilt, round ends) or it visibly jumps; the offset is measured once and on resize, never per frame.
- The fence front strip was removed from the Home photo cluster, since the band now shows it; only the drone view stays there.
- Every part opening the same way would repeat the owner's "everything moves the same" complaint, so each part needs its own opening.

In the code: website/src/components/about/pill-opens.tsx (PillOpens reads data-crop on the visible band img, sets --ab-from/--ab-clip and data-ab-armed); about-page.tsx (Pill `from`, .ab-band with fence-front.webp + fence-whole.webp, FENCE_CROP_WIDE 470,260,940x260 of 2000x570; FENCE_CROP_WHOLE y 820 of 1333); about.css (.ab-band, @keyframes ab-band, range entry 0% cover 50% on view-timeline --ab-band). Boards: side-session notes folder kim-ruch-kierunki/.
