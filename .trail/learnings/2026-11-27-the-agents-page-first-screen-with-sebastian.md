---
title: "The agents page first screen with a large prompt along the bottom was rejected as worse; motion needs one choreography, not islands of motion"
author: Sebastian
date: 2026-11-27
branch: redesign/decyzje
cost: { minutes: 21, tokens: 358824 }
id: l-9f5c1214
scope: repo
status: active
src: agent
touches:
  - src/components/agents/progress.tsx
  - src/components/agents/dark-bar.tsx
  - src/components/agents/sessions-drop.tsx
  - src/components/agents/agents-page.tsx
  - src/components/agents/agents.css
---

## Decided
On 2026-11-27 the owner looked at the built "Jak pracuję z agentami" page: good direction and design overall. The prompt idea ("agent › gotowe" struck through, "ja › sprawdzam") stays. The first screen around it still needs work. He also asked for the transitions between sections and the entry animations to get one choreography for the whole page: the plates that move on the scroll look good, but next to the still parts (text blocks, section edges) the contrast between motion and no motion is too strong.
The tool the agent could not read in rule 5 is not named on the page (owner: he only tested it once and dropped it); its half is titled "Bez odczytu" / "No read access".

## Tried and ruled out
A first screen with the title on top, the line and facts in a right-hand column, and the prompt set large across the bottom edge so it runs straight into the checks below it. The owner said it looks worse than the first build; it was reverted the same day.

## Watch out
Do not iterate the first screen by small code rounds; agree a direction first (the About page needed Fable's three directions for the same problem). Plan the choreography as one story across sections (how each plate hands over to the next, how text blocks enter) before changing motion, so still parts do not sit as dead gaps between scroll-driven plates.

In the code: src/components/agents/agents-page.tsx, src/components/agents/agents.css (first screen uses the shared SubpageOpen; .ag-prompt is its object), src/components/agents/progress.tsx (writes --p per plate), src/components/agents/sessions-drop.tsx (the only liquid). Messages: agentsPage.* in src/i18n/messages/{pl,en}.json.
