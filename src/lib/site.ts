export const SITE_ORIGIN = 'https://kolbusz.xyz'
export const SITE_AUTHOR = 'Sebastian Kolbusz'
/** One brand string for og:site_name, the title suffix and schema `name`. */
export const SITE_NAME = 'Sebastian Kolbusz'
/**
 * One professional label for metadata and `jobTitle` (SEB-66), so search engines
 * and AI assistants see a single entity. Local web design for Podhale firms is
 * stronypodhale.pl's market, so nothing here claims it.
 */
export const SITE_ROLE = 'Creative Developer · Full-stack Engineer'
export const SITE_DESCRIPTION =
  'Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.'
export const SITE_TWITTER_HANDLE = '@s_kolbusz'
/** The share card for the home page, made by scripts/og/generate-og.mjs like the subpages' cards. */
export const SITE_SOCIAL_IMAGE_PATH = '/og/home.png'
export const SITE_SOCIAL_IMAGE_ALT = 'Sebastian Kolbusz'

export function toAbsoluteSiteUrl(pathname: string) {
  return `${SITE_ORIGIN}${pathname.startsWith('/') ? pathname : `/${pathname}`}`
}
