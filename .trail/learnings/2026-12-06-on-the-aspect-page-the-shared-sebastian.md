---
title: "On the aspect page the shared contact block moves with the scroll, with a crop frame closing onto the address"
author: Sebastian
date: 2026-12-06
branch: feat/aspect-preview-page
cost: { minutes: 15, tokens: 101340 }
id: l-ad641c90
scope: repo
status: active
src: agent
---

## Decided
On 2026-12-06 the owner approved a contact entrance that runs with the scroll, for this page only.
- A crop frame of four 2px edges is drawn round the contact block, starting a little outside it, then closes onto the email address.
- A focal cross lands on the @.
- The line, the address's three parts (each in its own mask), the actions, the ways in (rule, then label, then handle) and the footer all come in on the scroll, both ways.
- contact.css's own timed entrance, which plays once on sight, is switched off under `.apx`.

## Watch out
- Measure the address by its masks less their padding, not by `.ct-addr`'s box. An inline box in Mattone is stretched by the font's tall metrics, and the first frame closed round the line above and the actions below.
- On a phone the address is two lines (the domain is a block), so the frame is the union of all three masks.
- The masks carry 0.5em of bottom padding for the underline, so a part must start 105% + 0.5em down, or the tops of its letters show early.
- The cross needs `scale(0)` in CSS, or it shows unplaced before the first build.
- Wrapping is undone on cleanup through `nodes`. React never rerenders the address, the `li`s or the extra children.

In the code: aspect-motion.tsx (contact setup after the typers; contact block in build()), aspect.css (.apx .ct overrides, .apx-ct-*).
