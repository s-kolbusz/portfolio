---
title: "Share cards are just the name or headline on the hero's contour lines, with no liquid drop"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 27, tokens: 201266 }
id: l-744cd4dc
scope: repo
status: active
src: agent
touches:
  - public/apple-touch-icon.png
  - public/icon-192.png
  - public/icon-512.png
  - public/icon-maskable-512.png
  - scripts/icons/generate-icons.mjs
  - src/app/manifest.ts
---

## Decided
The owner approved minimal share cards (2026-12-04): paper with the hero's contour lines and one Mattone Black line. Home shows "Sebastian Kolbusz". Each subpage shows its own headline (about: "I don't take things on trust." / "Nie wierzę na słowo."; agents: "How do I know an agent is done?" / "Skąd wiem, że agent skończył?") with the name small underneath. Copy comes from the page messages, so no new text.

## Tried and ruled out
- A flat frame of the interactive hero: "płaski kadr", looked cheap.
- A card full of slogans and fact lines: the owner wants minimal, no flood of content.
- An SK mark with the drop as a full stop: read like piczura.com's logo.
- A still drop, then a WebGL-rendered liquid-glass drop from the corner refracting the name: "wygląda paskudnie". A drop without motion loses its character.

## Watch out
kolbusz.xyz is a recruiter portfolio. Never lead the cards or descriptions with "websites"; that belongs to stronypodhale.pl.

In the code: scripts/og/generate-og.mjs writes public/og/{home,about-en,about-pl,agents-en,agents-pl}.png from scripts/og/contours.png and the messages JSON; buildStaticPageMetadata({ card }) wires them; legacy keeps /images/og-image.png.
