---
title: "A value shared by a server page and a client component lives in a plain module, not in the client file"
author: Sebastian
date: 2026-12-05
branch: feat/aspect-preview-page
cost: { minutes: 7, tokens: 141311 }
id: l-c860f540
scope: repo
status: active
src: agent
touches:
  - src/components/aspect/aspect-page.tsx
  - src/components/aspect/aspect.css
  - src/components/aspect/frame-walk.tsx
  - src/components/aspect/photo.ts
  - src/components/sections/aspect-demo.tsx
  - public/images/aspect/zakofy-hero.webp
---

## Decided
Data that both a server component and a 'use client' component need (here the aspect page's photo: file, size, subject point) goes in a plain module with no 'use client', and both import it from there.

## Tried and ruled out
Exporting the constant from the client component's file and importing it into the server page. The server gets a client reference, not the object, so every field reads as undefined. Typecheck and lint pass; the only sign was a 404 for /pl/undefined, and the live editor never mounted its photo.

## Watch out
The walk's photo lands on the editor's photo by measuring the editor's photo in the page. If the demo gets no photo, nothing errors: the landing just never gets built.

In the code: src/components/aspect/photo.ts (PHOTO), imported by aspect-page.tsx (server) and frame-walk.tsx (client).
