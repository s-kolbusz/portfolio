import { isSitePage } from './site-pages'

/** the old site, frozen at /legacy/<locale> since the redesign took the root (owner, 2026-12-04) */
export const LEGACY_BASE = '/legacy'

/** '/' → the base, '/#part' → base#part, '/cv' → base/cv; anything not starting with '/' passes through */
function under(base: string, href: string) {
  if (!href.startsWith('/')) return href
  if (href === '/') return base
  if (href.startsWith('/#')) return `${base}${href.slice(1)}`
  return `${base}${href}`
}

/**
 * An address on the old site: every page of it stays under /legacy/<locale>, except a page that moved to
 * the new site (the CV, 2026-12-04), which leads to its new address.
 */
export function legacyHref(href: string, locale: string) {
  if (isSitePage(href)) return under(`/${locale}`, href)
  return under(`${LEGACY_BASE}/${locale}`, href)
}

/**
 * An address on the new site: the home, its #parts and the built subpages at /<locale>; the pages only
 * the old design has lead to /legacy/<locale>.
 */
export function siteHref(href: string, locale: string) {
  const path = href.split('#')[0]
  if (path === '/' || path === '' || isSitePage(path)) return under(`/${locale}`, href)
  return under(`${LEGACY_BASE}/${locale}`, href)
}

/** the pathname without /<locale> or /legacy/<locale> in front, as next-intl's usePathname reports it */
export function stripLocale(pathname: string) {
  const match = /^(?:\/legacy)?\/(?:en|pl)(\/.*)?$/.exec(pathname)
  if (match) return match[1] || '/'
  return pathname
}
