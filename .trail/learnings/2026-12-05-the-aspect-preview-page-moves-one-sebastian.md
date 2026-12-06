---
title: "The aspect-preview page moves one fixed-size photo under a clipped frame, and its rough build is checked on the Vercel preview"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 6, tokens: 64803 }
id: l-3e924cae
scope: repo
status: active
src: agent
touches:
  - public/images/aspect/boats.jpg
  - "src/app/[locale]/aspect-preview/page.tsx"
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/frame-walk.tsx
---

## Decided
On 2026-12-05 the owner approved starting from the direction Fable wrote and Opus critiqued: one photo stays on screen and only its frame changes, through the README's three layouts (Homepage hero 21:9, Product card 1:1, Mobile feature 9:16) at the centre focal point, then the focal point moves to the subject and the frame opens back. The first step is a rough build of that scene for a check on his iPhone, before the rest of the page is designed.
The frame is a hard clip-path and the photo a fixed-size image moved by translate and scale, both sampled from the object-fit: cover maths and played on the page's ScrollTimeline.

## Tried and ruled out
Resizing the frame's box every frame (Fable's first version): Opus flagged it as the iPhone stutter the door work already ruled out.
16:9 and 4:3 as extra stops: they have no name in the README and teach nothing.

## Watch out
- Previews of this repo sit behind Vercel SSO (302 to vercel.com/sso-api), so an agent cannot screenshot them; long branch names get a hashed preview host, which only the Vercel bot's PR comment gives.
- Starting a second dev server for a worktree is blocked; ask the owner before running one.
- The boats photo is one of the old Zakofy demo photos; whether it may stay on the public page is not settled.
- Direction and critique: aspect-direction.md and aspect-critique.md in the session notes folder local_a3600b3f-…

In the code: src/components/aspect/frame-walk.tsx (stateAt, layout, SAMPLES), aspect.css, route src/app/[locale]/aspect-preview (noindex while rough).
