---
title: "A project case study must carry the case itself: description, origin, links, the live demo panel and decisions; one motion scene alone was rejected as empty"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 12, tokens: 131622 }
id: l-75889d2d
scope: repo
status: active
src: agent
touches:
  - public/images/aspect/fisherman.webp
  - public/images/aspect/overlays.webp
  - public/images/aspect/zakofy-hero.webp
  - public/images/aspect/zakofy-tours.webp
  - "src/app/[locale]/aspect-preview/page.tsx"
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/copy-command.tsx
  - src/components/aspect/frame-walk.tsx
  - src/i18n/messages/en.json
---

## Decided
2026-12-05, aspect-preview page: the owner judged the first build (the first screen plus one pinned frame-walk scene) "a nice MVP idea, but not the final page: empty, with no valuable content". He wants a case study page to describe the project, link to it (GitHub, npm), show the live editor in the Payload admin drawing again as on the home page, and tell the work. The page now carries origin (Zakofy screenshots), the frame walk, the demo, three decisions with real material, install, releases and FAQ.

## Tried and ruled out
- A motion-only page with short slogan lines ("Same photo. The walrus is gone."): he called the copy weird and artificial and the layout empty.
- Text in a narrow column beside a shape-changing frame: too much blank room; the sentence and readout now stand in one row above a full-width frame box.
- The walrus photo: not a good example of the problem.

## Watch out
Zakofy's gallery screenshots have a baked purple glow on their edges; the page uses cropped copies.

In the code: src/components/aspect/aspect-page.tsx, aspect.css; copy in the aspectPage block of the messages, brief aspect-copy-brief.md in the session notes.
