---
title: On the agents page --u is the layout unit; never use it as a script-written custom property
author: Sebastian
date: 2026-12-01
branch: redesign/decyzje
cost: { minutes: 17, tokens: 685873 }
id: l-77f15df9
scope: repo
status: active
src: agent
touches:
  - public/images/about/airchos-pill.webp
  - public/images/about/aspect-pill.webp
  - public/images/about/energy-dashboard.webp
  - public/images/about/energy-pill.webp
  - public/images/about/fence-drone.webp
  - public/images/about/fence-front.webp
  - public/images/about/fence-pill.webp
  - public/images/about/fence-whole.webp
  - public/images/about/printer-front.webp
  - public/images/about/printer-head.webp
---

## Watch out
The agents page sizes its type and spacing with calc(var(--u) * N). Writing a custom property named --u from a script on any element inside the page (here: an underline progress on the path list) silently overrides the unit for that subtree, and the rule-2 path words dropped to the browser default size. Nothing errors; it only shows in the render. Pick distinctive names for script-driven properties.

In the code: src/components/agents/ok-to-path.tsx writes --underline on .ag-path ol; agents.css reads it in `.ag-path ol[data-b] li[data-last] .ag-path__w::after`.
