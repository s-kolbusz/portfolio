// Statistics and error reports through the site's own address (2026-12-04), the same proxy as
// stronypodhale.pl's worker/analytics-proxy.ts.
//
// Ad blockers drop requests to known analytics hosts, so a visitor with one was invisible to
// Rybbit and Rustrak alike. Served from kolbusz.xyz, the same requests look like the site talking
// to itself. The paths are deliberately plain: a path named after the provider is the first thing a
// filter list matches.
//
//   /api/s/*  → Rybbit, analytics.limneidos.com/api/* (its script finds the rest of its endpoints
//               next to its own src)
//   /api/e    → Rustrak's Sentry envelope endpoint, the SDK's `tunnel` (src/lib/rustrak.ts)
//
// Nothing else is forwarded: this is not an open proxy.
//
// Why a Cloudflare Worker in front of a Vercel site, not a Next route or a rewrite: Rybbit tells
// people from bots by the visitor's address, which goes on as X-Forwarded-For. Traefik on the VPS
// keeps that header only from senders it trusts, and Cloudflare's address ranges are a fixed,
// published list it can trust; Vercel's are not. From Vercel every visit would arrive with a data
// centre's address, and Rybbit's bot detection convicts those. Rybbit trusts the header only with
// "First-Party Proxy" switched on in the site's settings. All other browser headers go along
// untouched for the same reason: Rybbit reads Accept-*, Sec-Fetch-* and the user agent.
//
// Deploy: `npx wrangler deploy -c worker/wrangler.jsonc` (routes on the kolbusz.xyz zone).

type Ctx = { waitUntil(promise: Promise<unknown>): void }

const RYBBIT = 'https://analytics.limneidos.com/api'
const RUSTRAK = 'https://rustrak.kolbusz.xyz'
// Public by construction, like the DSN it comes from (src/lib/rustrak.ts).
const RUSTRAK_PROJECT = '2'
const RUSTRAK_KEY = '3849f86fcbe54c73a0cd56ece6311e7b'

export const target = (url: URL): string | null => {
  const p = url.pathname
  if (p.startsWith('/api/s/')) return `${RYBBIT}/${p.slice('/api/s/'.length)}${url.search}`
  if (p === '/api/e') return `${RUSTRAK}/api/${RUSTRAK_PROJECT}/envelope/?sentry_key=${RUSTRAK_KEY}`
  return null
}

export const proxyAnalytics = async (request: Request, ctx?: Ctx): Promise<Response> => {
  const url = new URL(request.url)
  const to = target(url)
  if (!to) return new Response(null, { status: 404 })

  const headers = new Headers(request.headers)
  const ip = request.headers.get('cf-connecting-ip')
  if (ip) {
    headers.set('x-forwarded-for', ip)
    headers.set('x-real-ip', ip)
  }
  for (const h of ['host', 'cookie', 'cf-connecting-ip', 'cf-ray', 'cf-visitor', 'cf-worker'])
    headers.delete(h)

  const upstream = new Request(to, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    redirect: 'manual',
  })

  // The script is the same for everyone: cached at the edge for an hour, as Rybbit's own server
  // says, so most visits never reach the VPS for it.
  const isScript = request.method === 'GET' && url.pathname.endsWith('/script.js')
  const cache = (caches as unknown as { default: Cache }).default
  const key = new Request(to)
  if (isScript) {
    const hit = await cache.match(key)
    if (hit) return hit
  }

  let res: Response
  try {
    res = await fetch(upstream)
  } catch {
    return new Response(null, { status: 502 })
  }
  const out = new Response(res.body, res)
  out.headers.delete('set-cookie')
  if (isScript && res.ok) {
    out.headers.set('cache-control', 'public, max-age=3600')
    const put = cache.put(key, out.clone())
    if (ctx) ctx.waitUntil(put)
    else await put
  }
  return out
}

const worker = {
  fetch: (request: Request, _env: unknown, ctx?: Ctx) => proxyAnalytics(request, ctx),
}

export default worker
