---
title: "The statistics proxy forwards only what Rybbit's script calls, and error reports go without the visitor's address"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 3, tokens: 14704 }
id: l-0f9fe44a
scope: repo
status: active
src: agent
touches:
  - src/lib/analytics-proxy.test.ts
  - worker/analytics-proxy.ts
  - worker/wrangler.jsonc
---

## Decided
The Worker in front of kolbusz.xyz forwards an allowlist of Rybbit paths (the ones its tracking script calls: script.js, replay.js, track, identify, site tracking-config, feature-flags evaluate, session-replay record), not the whole Rybbit API: the panel's login and data endpoints must not be reachable through the site's address. Error envelopes go to Rustrak with only their content type; the visitor's IP and browser headers are not sent, because the PR promised error reports without visitor data. Rybbit still gets the client IP and browser headers, which its bot detection needs.
Bodies are capped while streaming (200 KB envelopes, 1 MB Rybbit), so a body without Content-Length is never buffered whole.

## Watch out
- A literal "../" in a test URL is folded by URL() before the allowlist sees it, so such a test passes vacuously; test encoded %2F and %2e instead.
- When Rybbit's script gains a new endpoint, add it to the allowlist or that feature silently 404s.
- The live Worker changes only after `npx wrangler deploy -c worker/wrangler.jsonc`; merging the PR does not deploy it.

In the code: worker/analytics-proxy.ts (RYBBIT_PATHS, readCapped, MAX_ENVELOPE, MAX_RYBBIT_BODY), src/lib/analytics-proxy.test.ts.
