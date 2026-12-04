---
title: "The statistics proxy forwards only what Rybbit's script calls, and error reports keep the browser but not the visitor's address"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 1, tokens: 9665 }
id: l-dffff578
scope: repo
status: active
replaces: l-0f9fe44a
src: agent
touches:
  - src/lib/analytics-proxy.test.ts
  - src/lib/rustrak.ts
  - worker/analytics-proxy.ts
  - worker/wrangler.jsonc
---

## Decided
The Worker in front of kolbusz.xyz forwards an allowlist of Rybbit paths (the ones its tracking script calls: script.js, replay.js, track, identify, site tracking-config, feature-flags evaluate, session-replay record), not the whole Rybbit API: the panel's login and data endpoints must not be reachable through the site's address.
Error reports keep the browser: the SDK collects the user agent and referrer, and the Worker passes the user agent and language to Rustrak. The owner (2026-12-04): browser data is critical information about an error. What stays out is what describes the visitor rather than the error: the client address, user info and cookies.
Bodies are capped while streaming (200 KB envelopes, 1 MB Rybbit), so a body without Content-Length is never buffered whole.

## Tried and ruled out
Error envelopes with only their content type and httpHeaders off in the SDK: reports lost which browser and system failed.

## Watch out
- A literal "../" in a test URL is folded by URL() before the allowlist sees it; test encoded %2F and %2e instead.
- When Rybbit's script gains a new endpoint, add it to the allowlist or that feature silently 404s.
- The live Worker changes only after `npx wrangler deploy -c worker/wrangler.jsonc`; merging the PR does not deploy it.

In the code: worker/analytics-proxy.ts (RYBBIT_PATHS, readCapped, envelope headers), src/lib/rustrak.ts (dataCollection), src/lib/analytics-proxy.test.ts.
