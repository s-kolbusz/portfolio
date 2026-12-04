import { isSitePage } from '@/i18n/site-pages'

/**
 * The subpages of the redesign, in the order their doors lead (owner, 2026-11-26): About → How I work
 * with agents. The ready2order and piczura.com pages come later; until ready2order is built, /agents ends
 * without a door (owner, 2026-12-04: no door to a page that is not there yet). `key` names the page in the `subpages` messages (title, the
 * title's quiet tail, the door's line). A page not built yet still shows its door, which then does not open.
 */
export interface Subpage {
  key: 'about' | 'agents'
  href: string
}

export const SUBPAGES: Subpage[] = [
  { key: 'about', href: '/about' },
  { key: 'agents', href: '/agents' },
]

export function nextSubpage(key: Subpage['key']) {
  const at = SUBPAGES.findIndex((page) => page.key === key)
  const next = SUBPAGES[at + 1]
  return next ? { ...next, built: isSitePage(next.href) } : null
}
