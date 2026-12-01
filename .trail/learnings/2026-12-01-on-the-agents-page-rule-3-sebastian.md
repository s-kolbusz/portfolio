---
title: "On the agents page rule 3's arrival is played by the scroll while its screen stands, held by moving what is seen, never by a sticky pin"
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 45, tokens: 267455 }
id: l-27e4c592
scope: repo
status: active
replaces: l-54b9880b
src: agent
touches:
  - src/components/agents/files-title.tsx
---

## Decided
2026-12-02, owner, handoff 2 -> 3 ("Jak pracuję z agentami"): the arrival of the huge title is the handoff. Rule 2 stands still (covered, not pushed) while rule 3's desk slides over it; the title's lines rise at different speeds and close up under the site bar; then, while the screen stands, the scroll takes "nie w rozmowie." off to the left, slides the note in from the right, writes the text, writes the note. Everything follows the scroll, both ways: no timers, no wheel wall (owner: typing on its own clock was frustrating). The section fills the screen the whole time (no strip of the next section).

## Tried and ruled out
- A timed line exit with a wheel wall, and rule 2 sinking via a JS transform: owner saw rule 2 shake and called it glued-on.
- A CSS sticky pin for rule 3: the note-to-brief handoff measures the note's holder from layout, and a sticky screen is never where its layout puts it (a bottom-sticky one is pulled up before; a top-sticky one ends lower after), so the note turned into the brief too early.
- Holding with a heavy wheel brake: Lenis momentum carried the title under the bar anyway.

## Watch out
- Rule 2 is held with CSS sticky (inline position/top) inside a wrapper with rule 3; JS-compensated holds shake on iOS, where the browser scrolls natively.
- The held items (title words, text, note via --hold-y) start SEQ above their layout place (rule 3 gets SEQ more top padding) and end exactly at it; never transform the note's holder.
- On phones the rule does not fit one screen: nothing is held; the line leaves and the text is written by the scroll earlier (EARLY).

In the code: src/components/agents/files-title.tsx (SEQ, OUT/NOTE_IN/TEXT/WRITE, EARLY, lenis.on('scroll') paint), agents.css (.ag-r3[data-tight], [data-seq], --seq-len, --hold-y, --note-in, --text-in), agents-page.tsx (.ag-r23 wrapper, .ag-r3__w), ok-to-path.tsx (measure clears r2 position/top; typing is a scroll-driven tape with a 0.45 wheel brake).
