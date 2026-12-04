import { routing, type Locale } from '@/i18n/routing'
import { SITE_PAGES } from '@/i18n/site-pages'
import { toAbsoluteSiteUrl } from '@/lib/site'

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const currentLocale = locale as Locale
  const locales = routing.locales

  // The site at /<locale>: the home and its built subpages. The old site at /legacy is noindex and stays
  // out (owner, 2026-12-04), as do the internal design previews.
  const routes = ['', ...SITE_PAGES]
  const sitemapEntries = routes.map((route) => {
    const url = toAbsoluteSiteUrl(`/${currentLocale}${route}`)

    // x-default points to the "en" (default) variant for each route
    const defaultHref = toAbsoluteSiteUrl(`/${routing.defaultLocale}${route}`)
    const alternates = [
      `<xhtml:link rel="alternate" hreflang="x-default" href="${defaultHref}" />`,
      ...locales.map(
        (l) =>
          `<xhtml:link rel="alternate" hreflang="${l}" href="${toAbsoluteSiteUrl(`/${l}${route}`)}" />`
      ),
    ].join('\n    ')

    return `  <url>
    <loc>${url}</loc>
    ${alternates}
  </url>`
  })

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries.join('\n')}
</urlset>`

  return new Response(sitemapXml, {
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
