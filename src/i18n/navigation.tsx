'use client'

import { siteHref } from './hrefs'
import { createPrefixedNavigation } from './prefixed-navigation'

/**
 * Navigation for the site at /<locale>: the home, its #parts and the built subpages (SITE_PAGES) stay
 * here; the pages only the old design has (CV, projects, services) lead to /legacy/<locale>.
 */
const navigation = createPrefixedNavigation(siteHref)

export const Link = navigation.Link
export const usePathname = navigation.usePathname
export const useRouter = navigation.useRouter
