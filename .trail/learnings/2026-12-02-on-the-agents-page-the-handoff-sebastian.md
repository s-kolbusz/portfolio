---
title: "On the agents page the handoff from rule 5 to rule 6 is Linear's document held beside the measurement, whose first line becomes rule 6's first line"
author: Sebastian
date: 2026-12-02
branch: redesign/decyzje
cost: { minutes: 24, tokens: 175703 }
id: l-d9be8619
scope: repo
status: active
src: agent
touches:
  - src/components/agents/line-to-board.tsx
  - src/components/agents/linear-to-board.tsx
  - src/components/agents/agents-page.tsx
  - src/components/agents/file-to-doc.tsx
---

## Decided
2026-12-02, owner ("Jest super"), handoff 5 -> 6 on "Jak pracuję z agentami": the carried object is Linear's whole document, not a lone sentence. Desktop: Linear's ink half spans the plane row and the foot row; its document is held (sticky) on the right while rule 5's foot ("1 2 3 trail", paragraphs now under the numbers) scrolls on the left, fully uncovered - the two tools that passed (read test, measurement) stand side by side. Rule 6's ink comes up under the half as the same ink and widens left; the document's first line is lifted out (a gap stays), moves left and shrinks into rule 6's first paragraph; the rest of the document lets go and scrolls away; rule 6's top stands centred while a caret types the line's end ("; ideas have a separate place"), then the board is laid once the document is gone. Phones: the document has its own ink, is held under the bar and the foot comes up over it (clip) until only its head (Linear, tab, first line) is left; rule 6's ink meets the head, the line goes down into place.
## Tried and ruled out
- The sentence alone held under the bar on a strip while the trail section passed (two builds): owner called it a draft, then said it pushed the trail section into the background and covered it. A strip that grows down only after the trail leaves needs a blank screen under trail - owner: "debilny pomysł".
- Holding the sentence lower (centred) made a big ink block that covered trail's paragraphs.
## Watch out
- The document's sticky room (.ag-split__room) is taller than the half but gets an equal negative margin-bottom; without it the half, rule 5 and every --p timing grow (measured rule 6 711 px off).
- On phones the document's negative margins move its release: the room height adds margin-bottom minus margin-top.
- file-to-doc (4 -> 5) measures its target inside that document: it unsets the document's sticky position and top while measuring.
- The document's line and the flying copy get a <br> where rule 6's paragraph wraps its first line, so nothing rewraps in flight (EN at 1280 wrapped "next / step" differently).
In the code: src/components/agents/linear-to-board.tsx (F0 lift, REL release, S3 land, S4 typed, B0/B1 board), agents-page.tsx (.ag-split__linear > .ag-split__room > .ag-split__doc, foot inside .ag-split, r6.p1 <t> tail), agents.css (.ag-split grid rows, phone .ag-split__doc ink, .ag-r6::before --widen, .ag-carry), file-to-doc.tsx measure(), messages r6.p1 <t>.
