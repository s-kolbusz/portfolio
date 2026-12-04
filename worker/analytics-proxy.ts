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
// Nothing else is forwarded: only the Rybbit paths its script calls (RYBBIT_PATHS) and the one
// envelope endpoint. This is not an open proxy.
//
// Why a Cloudflare Worker in front of a Vercel site, not a Next route or a rewrite: Rybbit tells
// people from bots by the visitor's address, which goes on as X-Forwarded-For. Traefik on the VPS
// keeps that header only from senders it trusts, and Cloudflare's address ranges are a fixed,
// published list it can trust; Vercel's are not. From Vercel every visit would arrive with a data
// centre's address, and Rybbit's bot detection convicts those. Rybbit trusts the header only with
// "First-Party Proxy" switched on in the site's settings. Rybbit's other browser headers go along
// untouched for the same reason: it reads Accept-*, Sec-Fetch-* and the user agent. Error reports
// keep the user agent and language (which browser failed) but never the visitor's address.
//
// Deploy: `npx wrangler deploy -c worker/wrangler.jsonc` (routes on the kolbusz.xyz zone).

type Ctx = { waitUntil(promise: Promise<unknown>): void }

const RYBBIT = 'https://analytics.limneidos.com/api'
const RUSTRAK = 'https://rustrak.limneidos.com'
// Public by construction, like the DSN it comes from (src/lib/rustrak.ts).
const RUSTRAK_PROJECT = '2'
const RUSTRAK_KEY = '3849f86fcbe54c73a0cd56ece6311e7b'

// Only what Rybbit's script calls (its script.js, 2026-12): every other path of its API (the
// dashboard's login, sites, exports) stays off this address. `{id}` is a site id.
const RYBBIT_PATHS = [
  /^script\.js$/,
  /^replay\.js$/,
  /^track$/,
  /^identify$/,
  /^site\/tracking-config\/[\w-]+$/,
  /^site\/[\w-]+\/feature-flags\/evaluate$/,
  /^session-replay\/record\/[\w-]+$/,
]

/** the error envelopes are a few KB; anything far larger is not the SDK */
export const MAX_ENVELOPE = 200_000
/** Rybbit's events are small; a session-replay batch is the largest it sends */
export const MAX_RYBBIT_BODY = 1_000_000

export const target = (url: URL): string | null => {
  const p = url.pathname
  if (p.startsWith('/api/s/')) {
    const rest = p.slice('/api/s/'.length)
    if (!RYBBIT_PATHS.some((re) => re.test(rest))) return null
    return `${RYBBIT}/${rest}${url.search}`
  }
  if (p === '/api/e') return `${RUSTRAK}/api/${RUSTRAK_PROJECT}/envelope/?sentry_key=${RUSTRAK_KEY}`
  return null
}

const tooLarge = (request: Request, max: number) =>
  Number(request.headers.get('content-length') ?? 0) > max

/** the body, read until it passes `max` bytes and no further; null when it is larger */
export const readCapped = async (
  request: Request,
  max: number
): Promise<Uint8Array<ArrayBuffer> | null> => {
  if (!request.body) return new Uint8Array(new ArrayBuffer(0))
  const reader = request.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null
    }
    parts.push(value)
  }
  const out = new Uint8Array(new ArrayBuffer(size))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.byteLength
  }
  return out
}

export const proxyAnalytics = async (request: Request, ctx?: Ctx): Promise<Response> => {
  const url = new URL(request.url)
  const to = target(url)
  if (!to) return new Response(null, { status: 404 })

  const isEnvelope = url.pathname === '/api/e'
  const allowed = isEnvelope ? ['POST'] : ['GET', 'HEAD', 'POST']
  if (!allowed.includes(request.method)) {
    return new Response(null, { status: 405, headers: { allow: allowed.join(', ') } })
  }

  let headers: Headers
  let body: BodyInit | null | undefined
  if (isEnvelope) {
    // An error report keeps which browser it came from (its user agent and language: Rustrak shows
    // the browser and system from them, owner 2026-12-04), never the visitor's address. The body is
    // read with a cap so a chunked upload without Content-Length is held to the same limit.
    if (tooLarge(request, MAX_ENVELOPE)) return new Response(null, { status: 413 })
    const bytes = await readCapped(request, MAX_ENVELOPE)
    if (!bytes) return new Response(null, { status: 413 })
    headers = new Headers()
    for (const h of ['content-type', 'user-agent', 'accept-language']) {
      const value = request.headers.get(h)
      if (value) headers.set(h, value)
    }
    body = bytes
  } else {
    if (tooLarge(request, MAX_RYBBIT_BODY)) return new Response(null, { status: 413 })
    headers = new Headers(request.headers)
    const ip = request.headers.get('cf-connecting-ip')
    if (ip) {
      headers.set('x-forwarded-for', ip)
      headers.set('x-real-ip', ip)
    }
    for (const h of [
      'host',
      'cookie',
      'authorization',
      'x-api-key',
      'true-client-ip',
      'cf-connecting-ip',
      'cf-ray',
      'cf-visitor',
      'cf-worker',
    ])
      headers.delete(h)
    if (request.method === 'POST') {
      const bytes = await readCapped(request, MAX_RYBBIT_BODY)
      if (!bytes) return new Response(null, { status: 413 })
      body = bytes
    }
  }

  const upstream = new Request(to, { method: request.method, headers, body, redirect: 'manual' })

  // The script is the same for everyone: cached at the edge for an hour, as Rybbit's own server
  // says, so most visits never reach the VPS for it. One key whatever the query, so a random
  // `?x=` cannot fill the cache or skip it.
  const isScript = request.method === 'GET' && url.pathname === '/api/s/script.js'
  const cache = isScript ? (caches as unknown as { default: Cache }).default : null
  const key = new Request(`${RYBBIT}/script.js`)
  if (cache) {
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
  if (cache && res.ok) {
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
