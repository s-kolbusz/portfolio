---
title: "The site bar is server-rendered and enters with the page; entry fades start at 1% opacity so Chrome counts LCP"
author: Sebastian
date: 2026-12-05
branch: fix/bar-entry
cost: { minutes: 18, tokens: 177761 }
id: l-325b7c77
scope: repo
status: active
src: agent
touches:
  - src/components/ui/client-overlays.tsx
---

## Decided
On 2026-12-05 the owner asked that the top bar stop blinking in after load and stop leaving its space empty until then: on a motion-led site it must come in with the page's own entry. The bar (SiteNav) is now in the server HTML instead of mounting 700 ms after load, and on every page but home it rises in with a CSS animation on the first paint, timed with the first screen's label and title (0.15 s). Home still waits for the hero's loader.

## Tried and ruled out
Keeping the bar client-only and animating it on mount: it still arrives after the page has settled, over space kept free for it. That is the thing the owner objected to.

## Watch out
- The blink on the agents page was the bar painting paper and turning ink one frame later (DarkBar runs after mount). Before DarkBar has measured, a CSS guess paints the bar ink when the page opens on an ink part. DarkBar marks html[data-dark-bar] once it has run, and the guess steps aside.
- Chrome does not count text first painted at opacity 0 as LCP until something repaints it. The old late bar mount was that repaint, by accident. Without it, /agents LCP jumped to the typed prompt seconds later (Lighthouse mobile 5.3 s to 7.0 s, score ~75). The fix is that sp-up starts from opacity 0.01, which the eye cannot see: LCP equals FCP (1.5 s) and the score goes to 99. Keep any fade-in on large first-screen text above 0.
- Lab FCP on subpages rose ~140 ms, because the bar's CSS is now render-blocking. Performance scores did not drop.

In the code: src/components/ui/client-overlays.tsx (static SiteNav import), site-nav.tsx data-enter, site-nav.css site-bar-in and the html:not([data-dark-bar]) guess, dark-bar.tsx data-dark-bar, subpage.css @keyframes sp-up.
