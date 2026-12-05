---
title: "The aspect-preview page moves one fixed-size photo under a clipped frame, and the photo's subject must be small and near an edge"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 4, tokens: 35817 }
id: l-f6b5dd78
scope: repo
status: active
replaces: l-3e924cae
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/frame-walk.tsx
---

## Decided
2026-12-05: scene 1 shows one photo going through the README's three layouts (hero 21:9, card 1:1, mobile 9:16) at the centre focal point, then the focal point moves to the subject and the frame opens back. The frame is a hard clip-path; the photo is a fixed-size image moved by translate and scale. Both are sampled from the object-fit: cover maths and played on the page's ScrollTimeline. The owner checks it on his iPhone before the rest of the page is built.

## Tried and ruled out
- Resizing the frame's box every frame: it stutters on the iPhone, as the door work already showed.
- 16:9 and 4:3 stops: the README gives them no name.
- The old Zakofy boats photo: the boats are too big to leave any frame, so "the subject is gone" was false. The walrus photo (subject 82% 40%) is halved by the card and gone in the portrait frame.

## Watch out
- Pick any new photo by checking it against the three frames first.
- Vercel previews sit behind SSO, so an agent cannot screenshot them. Check locally only after the owner allows a server.

In the code: src/components/aspect/frame-walk.tsx (PHOTO, STEPS, layout); route src/app/[locale]/aspect-preview is noindex while rough.
