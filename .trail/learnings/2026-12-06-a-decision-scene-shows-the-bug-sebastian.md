---
title: A decision scene shows the bug on a page and the number visibly moving the point
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 12, tokens: 23175 }
id: l-47afe0d8
scope: repo
status: active
replaces: l-b6bd3302
src: agent
touches:
  - src/components/aspect/aspect-motion.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/decision-scenes.tsx
---

## Tried and ruled out
- First version: the crop and a ruler while focalX counted from 30 to 12.5. The owner said it made no sense, because nothing showed what the wrong number broke.
- Second version: added a page card that changed with the number, but the editor's cross stood still. The owner called it absurd, because the preview changed and nothing on the photo moved to explain why.

## Decided
- The cross is the editor's point and it stays where it is.
- A green line marks the point the page reads from the number. It shows on the photo at 20 + .8 × 30 = 44%, on the sea, and in the card.
- As the number counts down to 12.5, both lines slide: the one on the photo onto the cross, the one in the card along with its image. The cause is on screen, and the card follows it.

## Watch out
- A focal point puts the subject at that share of the box, not in its centre. At 12.5 he sits near the card's left edge. Never promise "centred", and never fake the number.
- In any scene where a value changes an output, show the value moving something on screen.

In the code: decision-scenes.tsx FocalScene (pin, pin-card); aspect-motion.tsx focal branch (pin(44,30), pin(30,12.5), crop translateX -21.375% × f; count window 0.55-0.85, all linear); aspect.css .apx-focal__pin is a frame-wide box with a left border, so translateX in % equals a share of the frame.
