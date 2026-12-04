---
title: "Chrome's Back skips the page a door was gone through from; the door code bounces back onto it with the Navigation API"
author: Sebastian
date: 2026-11-29
branch: redesign/decyzje
cost: { minutes: 10, tokens: 42502 }
id: l-10b69bc6
scope: repo
status: active
src: agent
touches:
  - src/components/subpage/door.tsx
---

## Decided
Chrome's history manipulation intervention skips, on the Back and Forward buttons, an entry whose page added the next entry without a user gesture. A scroll is not a gesture. So after going through a door, Back jumped from the agents page straight to home, while the long-press menu still listed "Kim jestem". It only worked when the reader had clicked or typed on that page first (owner, 2026-11-29: "sometimes Back works"). The owner wants scroll-only doors, not a click to confirm.
goThrough stores the current Navigation API entry key in sessionStorage ('door-origins'). On a 'traverse' currententrychange that jumps exactly two entries over a stored key, a capture-phase popstate listener (ahead of Next's) stops the event and calls history.go(±1) back onto the skipped page. Next never renders the page in between.

## Watch out
Next replaces the entry right after a traversal (a 'replace' currententrychange before popstate): only traverse events may set or clear the flag. Playwright's goBack and history.back do not apply the intervention. Test by simulating the skip with history.go(-2) and history.go(2) (scratchpad door/skip.mjs). A deliberate two-step jump over a door page also lands on that page.

In the code: src/components/subpage/door.tsx (rememberDoorOrigin, the navigation listener, the capture popstate).
