---
title: "Polish copy is briefed to Codex by section and field purpose, never with the English sentence beside each key"
author: Sebastian
date: 2026-11-20
branch: redesign/decyzje
cost: { minutes: 11, tokens: 176294 }
id: l-c19b5fa7
scope: repo
status: active
src: agent
touches:
  - src/components/canvas/liquid-hero/hero-textures.ts
  - src/i18n/messages/pl.json
---

## Decided
On 2026-11-20 the owner rejected the first Polish for the new sections (hero, stronypodhale.pl scene, plugin, ready2order, menu): it read like calques of the English. The English gives context only. For Polish, Codex now gets the English of each whole section once as background. Each field is then described by what it does on the page, its facts and its length limit, with no English sentence next to it. Codex may spread thoughts differently between fields, and it must reread its Polish without the English.

## Tried and ruled out
A per-key brief listing "key — EN: '…' (max N chars)" for ~85 keys. Codex translated it line by line ("na start", "na własność", "aplikacje webowe", participle lists like "Odchudziłem, wydzieliłem, usunąłem"). One correction round on single phrases did not fix the translated feel.

## Watch out
The hero role line is drawn on canvas at a fixed size (Mattone 400, 13–20 px) and is not fitted to the box. At 13 px the English is 320 px wide against a 325 px block on a 375 px phone. The first Polish draft was 349 px and ran into the screen edge. Keep the role at 38 characters or fewer, and measure it with canvas measureText. A DOM overflow scan does not see it.

In the code: brief in the side-session notes as pl-copy-brief-v2.md; role layout in src/components/canvas/liquid-hero/hero-textures.ts (role size and bw); keys in src/i18n/messages/pl.json (liquidHero, signature, aspectDemo, ready2order, nav, navFacts).
