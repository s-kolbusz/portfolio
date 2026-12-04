---
title: "Wheel and trackpad scroll is truly damped now; Lenis was running a 1 s curve because easing was set, and going through a subpage door morphs the card into the…"
author: Sebastian
date: 2026-11-30
branch: redesign/decyzje
cost: { minutes: 14, tokens: 372744 }
id: l-f15ed313
scope: repo
status: active
replaces: l-bd4f6a6b
src: agent
touches:
  - src/lib/wheel-speed.ts
  - src/components/ui/smooth-scroller.tsx
  - src/components/subpage/scroll-brake.tsx
  - src/components/subpage/door.tsx
  - src/components/subpage/subpage.css
---

## Decided
Lenis glides after the wheel and trackpad with lerp 0.055, and one gesture moves the page at 0.7 of its raw distance (WHEEL_BASE), so a scroll-driven scene lasts longer under the same hand. Owner, 2026-11-30: scrolling had "zero smoothing", animations were "turbo fast", it should feel more like touch devices; approved on his own screen. Brakes (the home hero's data-scroll-heavy, the agents opening's ScrollBrake) multiply that base and never reset to 1. The heavy-scroll brake fades in and out over half a screen instead of switching at the scene's edge. Touch stays native.
Going through the door uses a view transition: the glimpse card is named door-card and its question door-title; in the update callback the router pushes, and once the new page is in, its .sp-open becomes door-card and its h1 door-title, so the card grows into the first screen and the question becomes the title. html[data-door-in] switches off the opening word rise. Without view transitions a veil in the card's ground opens to the full screen. The glimpse must look like the next page's first screen. The door only goes through on the reader's own pull; a scroll restored by Back springs the band back to rest.

## Tried and ruled out
Passing `easing` to the Lenis constructor "for programmatic scrolls": Lenis 1.3 sets duration = 1 whenever easing is given without a duration, and wheel events pass options.duration/easing, so every wheel event restarted a 1 s expo-out curve at full speed and the lerp was never used. The 2026-11-29 note that scrolling was damped was wrong for this reason. Programmatic scrollTo calls that name a duration get Lenis's own identical expo easing without it.
Lowering lerp alone (0.075 to 0.055) changed nothing while easing was set; measure before believing a value.
Waiting for the new page with requestAnimationFrame inside the view-transition callback: frames are held during the update, so it timed out. Poll with setTimeout.

## Watch out
Lenis 1.3 reads the wheel multiplier from lenis.virtualScroll.options; setting lenis.options.wheelMultiplier does nothing. Use setWheelFactor.
Measuring scroll in the hidden in-app browser pane is useless (rAF throttled); use a separate headless Chromium with trusted page.mouse.wheel events. The home page's liquid renders a few frames a second headless, so measure on /v2/pl/about.

In the code: src/components/ui/smooth-scroller.tsx (lerp, no easing, HEAVY_SCROLL_RAMP), src/lib/wheel-speed.ts (WHEEL_BASE, setWheelFactor), src/components/subpage/scroll-brake.tsx, src/components/subpage/door.tsx, src/components/subpage/subpage.css.
