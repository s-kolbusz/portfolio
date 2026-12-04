import { afterEach, describe, expect, it, vi } from 'vitest'

import { MAX_ENVELOPE, proxyAnalytics, target } from '../../worker/analytics-proxy'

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
    expect(target(at('/api/s/track/../auth'))).toBeNull()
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

  it('sends error reports with no visitor address or browser headers', async () => {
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
    expect([...sent!.headers.keys()]).toEqual(['content-type'])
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
})
