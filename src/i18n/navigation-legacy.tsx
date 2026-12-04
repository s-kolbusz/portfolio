'use client'

import { legacyHref } from './hrefs'
import { createPrefixedNavigation } from './prefixed-navigation'

/** Navigation for the old site at /legacy/<locale>: every link stays inside it (owner, 2026-12-04). */
const navigation = createPrefixedNavigation(legacyHref)

export const Link = navigation.Link
export const usePathname = navigation.usePathname
export const useRouter = navigation.useRouter
