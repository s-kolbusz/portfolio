/**
 * The subpages the new design has at /<locale>; a page joins this list when it is built. Every other page
 * (CV, projects, services) still exists only in the old design, which lives at /legacy/<locale>
 * (owner, 2026-12-04).
 */
export const SITE_PAGES = ['/about', '/agents', '/privacy'] as const

export function isSitePage(href: string) {
  const path = href.split('#')[0]
  return (SITE_PAGES as readonly string[]).includes(path)
}
