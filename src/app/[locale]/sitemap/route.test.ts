import { describe, expect, it } from 'vitest'

import { GET } from './route'

async function getSitemapXml(locale: string) {
  const response = await GET(new Request(`https://kolbusz.xyz/${locale}/sitemap.xml`), {
    params: Promise.resolve({ locale }),
  })
  return response.text()
}

describe('locale sitemap route', () => {
  it('returns valid XML with content-type text/xml', async () => {
    const response = await GET(new Request('https://kolbusz.xyz/en/sitemap.xml'), {
      params: Promise.resolve({ locale: 'en' }),
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('text/xml')
  })

  it('lists the home and the built subpages of the site', async () => {
    const xml = await getSitemapXml('en')

    expect(xml).toContain('<loc>https://kolbusz.xyz/en</loc>')
    expect(xml).toContain('<loc>https://kolbusz.xyz/en/about</loc>')
    expect(xml).toContain('<loc>https://kolbusz.xyz/en/agents</loc>')
    expect(xml).toContain('<loc>https://kolbusz.xyz/en/aspect-preview</loc>')
    expect(xml).toContain('<loc>https://kolbusz.xyz/en/ready2order</loc>')
    expect(xml).toContain('<loc>https://kolbusz.xyz/en/cv</loc>')
    expect(xml).toContain('<loc>https://kolbusz.xyz/en/privacy</loc>')
    expect(xml.match(/<url>/g)).toHaveLength(7)
  })

  it('gives every route both locales and an x-default on the en variant', async () => {
    const xml = await getSitemapXml('pl')

    expect(xml).toContain('<loc>https://kolbusz.xyz/pl/about</loc>')
    expect(xml).toContain('hreflang="en" href="https://kolbusz.xyz/en/about"')
    expect(xml).toContain('hreflang="pl" href="https://kolbusz.xyz/pl/about"')
    expect(xml).toContain('hreflang="x-default" href="https://kolbusz.xyz/en"')
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(7)
  })

  it('leaves out the old site at /legacy and the design previews', async () => {
    const xml = await getSitemapXml('en')

    expect(xml).not.toContain('/legacy')
    expect(xml).not.toContain('/projects')
    expect(xml).not.toContain('/design')
  })
})
