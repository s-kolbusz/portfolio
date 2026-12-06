import { isSitePage } from '@/i18n/site-pages'

/**
 * The subpages of the redesign, in the order their doors lead (owner, 2026-11-26): About → How I work
 * with agents → ready2order → aspect-preview (→ About). `key` names the page in the `subpages` messages (title, the
 * title's quiet tail, the door's line). A page not built yet still shows its door, which then does not open.
 */
export interface Subpage {
  key: 'about' | 'agents' | 'ready2order' | 'aspect-preview'
  href: string
}

export const SUBPAGES: Subpage[] = [
  { key: 'about', href: '/about' },
  { key: 'agents', href: '/agents' },
  { key: 'ready2order', href: '/ready2order' },
  { key: 'aspect-preview', href: '/aspect-preview' },
]

export function nextSubpage(key: Subpage['key']) {
  const at = SUBPAGES.findIndex((page) => page.key === key)
  const next = at >= 0 ? SUBPAGES[(at + 1) % SUBPAGES.length] : undefined
  return next ? { ...next, built: isSitePage(next.href) } : null
}
