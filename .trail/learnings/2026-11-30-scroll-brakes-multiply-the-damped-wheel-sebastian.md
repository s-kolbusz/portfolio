---
title: "Scroll brakes multiply the damped wheel speed, so brake values set before the damping must be loosened"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 1, tokens: 36924 }
id: l-c8bb6765
scope: repo
status: active
src: agent
touches:
  - src/components/subpage/scroll-brake.tsx
  - src/components/ui/smooth-scroller.tsx
  - src/lib/wheel-speed.ts
  - src/components/agents/agents-page.tsx
  - src/components/agents/agents.css
  - src/components/agents/sessions-drop.tsx
  - src/components/subpage/door.tsx
  - src/components/subpage/subpage-frame.tsx
  - src/components/subpage/subpage.css
  - src/i18n/messages/en.json
---

## Decided
On 2026-11-30 the owner said the stronypodhale scene on the home page took far too long to scroll through after wheel damping landed. Its hold brake was loosened from 0.45 to 0.85.

## Watch out
Before the damping fix, brakes wrote to an option Lenis never read, so every data-scroll-heavy value had no effect. Now brakes really apply, and they multiply WHEEL_BASE (0.7). A brake of 0.45 therefore means about 0.3 of raw speed, roughly 3x slower than the owner was used to. Check every old data-scroll-heavy value against that product.

In the code: src/lib/wheel-speed.ts (WHEEL_BASE, setWheelFactor), src/components/ui/smooth-scroller.tsx (HEAVY_SCROLL_FACTOR 0.6), hero.tsx hold marker data-scroll-heavy.
