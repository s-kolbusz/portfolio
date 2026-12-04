import { LEGACY_BASE } from '../i18n/hrefs'
import { routing } from '../i18n/routing'
import { isStudioCase } from './entry-href'
import { portfolioEntries } from './projects'

export type ProjectRedirect = {
  source: string
  destination: string
  statusCode: 301
}

/** pages only the old site has: their old addresses at /<locale> now live at /legacy/<locale> */
const LEGACY_PAGES = ['/projects', '/projects/:slug', '/services', '/design']

/** pages the old site had that the new site now has: their /legacy/<locale> addresses lead home */
const MOVED_HOME = ['/cv']

/**
 * 301s from the case-study pages of client work that moved to stronypodhale.pl
 * (SEB-20): both locales, plus the bare /projects/<id> that next-intl would
 * otherwise bounce through a 307 to the default locale first — one hop, straight
 * to the page that now describes the project. The old URLs are indexed, so a
 * redirect hands their signal to the studio's domain instead of wasting it on a
 * 404.
 *
 * Read by next.config.ts, which cannot resolve the @/ alias. Everything this file
 * imports, and everything those import, stays alias-free;
 * project-redirects.test.ts checks it.
 */
export function externalProjectRedirects(): ProjectRedirect[] {
  const prefixes = [
    '',
    ...routing.locales.map((locale) => `/${locale}`),
    ...routing.locales.map((locale) => `${LEGACY_BASE}/${locale}`),
  ]

  return portfolioEntries.filter(isStudioCase).flatMap((entry) =>
    prefixes.map((prefix) => ({
      source: `${prefix}/projects/${entry.id}`,
      destination: entry.studioCaseUrl,
      statusCode: 301 as const,
    }))
  )
}

/**
 * 301s for the swap of 2026-12-04 (owner): the redesign took /<locale> and the old site moved to
 * /legacy/<locale>. The old site's own pages keep their indexed addresses alive by pointing at their new
 * place; the redesign's preview addresses at /v2 point at the root; bare /legacy opens the English one.
 */
export function legacyRedirects(): ProjectRedirect[] {
  const locales = routing.locales.join('|')
  return [
    ...LEGACY_PAGES.map((page) => ({
      source: `/:locale(${locales})${page}`,
      destination: `${LEGACY_BASE}/:locale${page}`,
      statusCode: 301 as const,
    })),
    // the CV moved back from the old site to the new one (owner, 2026-12-04)
    ...MOVED_HOME.map((page) => ({
      source: `${LEGACY_BASE}/:locale(${locales})${page}`,
      destination: `/:locale${page}`,
      statusCode: 301 as const,
    })),
    { source: '/v2', destination: `/${routing.defaultLocale}`, statusCode: 301 },
    { source: '/v2/:path*', destination: '/:path*', statusCode: 301 },
    {
      source: LEGACY_BASE,
      destination: `${LEGACY_BASE}/${routing.defaultLocale}`,
      statusCode: 301,
    },
  ]
}
