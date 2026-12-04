import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  MAX_ENVELOPE,
  MAX_RYBBIT_BODY,
  proxyAnalytics,
  readCapped,
  target,
} from '../../worker/analytics-proxy'

const at = (path: string) => new URL(`https://kolbusz.xyz${path}`)

describe('analytics proxy target', () => {
  it('forwards only the Rybbit paths its script calls', () => {
    expect(target(at('/api/s/script.js'))).toBe('https://analytics.limneidos.com/api/script.js')
    expect(target(at('/api/s/track'))).toBe('https://analytics.limneidos.com/api/track')
    expect(target(at('/api/s/site/tracking-config/d0993c88b819'))).toBe(
      'https://analytics.limneidos.com/api/site/tracking-config/d0993c88b819'
    )
    expect(target(at('/api/s/auth/sign-in/email'))).toBeNull()
    expect(target(at('/api/s/sites/1/export'))).toBeNull()
    // encoded slashes and dots reach the allowlist as they are, and no pattern lets them through
    expect(target(at('/api/s/track%2F..%2Fauth'))).toBeNull()
    expect(target(at('/api/s/site/tracking-config/a%2Fb'))).toBeNull()
    expect(target(at('/api/s/script.js/x'))).toBeNull()
    expect(target(at('/elsewhere'))).toBeNull()
  })
})

describe('analytics proxy requests', () => {
  afterEach(() => vi.unstubAllGlobals())

  const upstreamOf = async (request: Request) => {
    const fetchMock = vi.fn<(request: Request) => Promise<Response>>(async () => new Response('ok'))
    vi.stubGlobal('fetch', fetchMock)
    const res = await proxyAnalytics(request)
    return { res, sent: fetchMock.mock.calls[0]?.[0] as Request | undefined }
  }

  it('sends error reports with the browser but without the visitor address', async () => {
    const { res, sent } = await upstreamOf(
      new Request('https://kolbusz.xyz/api/e', {
        method: 'POST',
        body: '{}',
        headers: {
          'content-type': 'text/plain;charset=UTF-8',
          'cf-connecting-ip': '203.0.113.7',
          'user-agent': 'Browser',
          referer: 'https://kolbusz.xyz/en',
          cookie: 'a=b',
        },
      })
    )
    expect(res.status).toBe(200)
    expect(sent!.headers.get('user-agent')).toBe('Browser')
    expect(sent!.headers.has('x-forwarded-for')).toBe(false)
    expect(sent!.headers.has('x-real-ip')).toBe(false)
    expect(sent!.headers.has('cf-connecting-ip')).toBe(false)
    expect(sent!.headers.has('cookie')).toBe(false)
  })

  it('refuses other methods and oversized error reports', async () => {
    expect((await upstreamOf(new Request('https://kolbusz.xyz/api/e'))).res.status).toBe(405)
    const big = new Request('https://kolbusz.xyz/api/e', {
      method: 'POST',
      body: 'x'.repeat(MAX_ENVELOPE + 1),
    })
    const { res, sent } = await upstreamOf(big)
    expect(res.status).toBe(413)
    expect(sent).toBeUndefined()
  })

  it('passes the visitor address to Rybbit but not credentials', async () => {
    const { sent } = await upstreamOf(
      new Request('https://kolbusz.xyz/api/s/track', {
        method: 'POST',
        body: '{}',
        headers: {
          'cf-connecting-ip': '203.0.113.7',
          authorization: 'Bearer x',
          'x-api-key': 'k',
          'user-agent': 'Browser',
        },
      })
    )
    expect(sent!.headers.get('x-forwarded-for')).toBe('203.0.113.7')
    expect(sent!.headers.get('user-agent')).toBe('Browser')
    expect(sent!.headers.has('authorization')).toBe(false)
    expect(sent!.headers.has('x-api-key')).toBe(false)
  })

  it('refuses other methods and oversized bodies on the Rybbit paths too', async () => {
    const put = new Request('https://kolbusz.xyz/api/s/track', { method: 'PUT', body: '{}' })
    expect((await upstreamOf(put)).res.status).toBe(405)
    const big = new Request('https://kolbusz.xyz/api/s/track', {
      method: 'POST',
      body: 'x'.repeat(MAX_RYBBIT_BODY + 1),
    })
    const { res, sent } = await upstreamOf(big)
    expect(res.status).toBe(413)
    expect(sent).toBeUndefined()
  })

  it('stops reading a body without Content-Length once it passes the cap', async () => {
    let pulled = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1
        controller.enqueue(new Uint8Array(64_000))
      },
    })
    const request = new Request('https://kolbusz.xyz/api/e', {
      method: 'POST',
      body: endless,
      // @ts-expect-error Node needs it for a streamed body; the Workers runtime does not
      duplex: 'half',
    })
    expect(await readCapped(request, MAX_ENVELOPE)).toBeNull()
    expect(pulled).toBeLessThan(10)
  })
})
