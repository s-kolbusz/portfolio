---
title: "The statistics proxy for kolbusz.xyz is a Cloudflare Worker in front of Vercel, not a Next route"
author: Sebastian
date: 2026-12-04
branch: feat/analytics-proxy
cost: { minutes: 26, tokens: 305815 }
id: l-f904b434
scope: repo
status: active
src: agent
touches:
  - src/lib/rustrak.ts
  - src/components/analytics/analytics.tsx
  - src/components/analytics/error-reports.tsx
  - worker/analytics-proxy.ts
  - worker/wrangler.jsonc
---

## Decided
On 2026-12-04 the owner chose a Cloudflare Worker on the kolbusz.xyz zone for the Rybbit and Rustrak proxy, the same code as stronypodhale.pl, while the site itself stays on Vercel. The Worker takes only /api/s/* (Rybbit) and /api/e (Sentry envelopes to Rustrak project 2); every other request goes past it to Vercel. When the site moves to Cloudflare Workers, the proxy module moves into the site's own Worker unchanged.

## Tried and ruled out
- Proxy through Vercel (next.config rewrites or a route handler): Rybbit tells people from bots by the visitor's address, sent on as X-Forwarded-For / X-Real-IP. Traefik on the VPS deletes those headers from senders it does not trust, and Vercel's egress addresses are not a fixed list it could trust, so every visit would arrive with a data-centre address and Rybbit would count it as a bot. Fine for error reports alone, wrong for statistics.
- Making Traefik trust every sender: anyone could then hand Rybbit any address, and the setting reaches the other services on the VPS.

## Watch out
- Before the Worker goes live: Traefik trusts Cloudflare's ranges (forwardedHeaders.trustedIPs on websecure) and Rybbit's site setting "First-Party Proxy" is on.
- The Worker is not deployed by Vercel: `npx wrangler deploy -c worker/wrangler.jsonc`. The Cloudflare login sees many accounts, so the one holding the kolbusz.xyz zone has to be picked.
- Sentry 11 has no `sendDefaultPii`; its replacement is `dataCollection`.

In the code:
- worker/analytics-proxy.ts, worker/wrangler.jsonc
- src/components/analytics/analytics.tsx, error-reports.tsx, src/lib/rustrak.ts
