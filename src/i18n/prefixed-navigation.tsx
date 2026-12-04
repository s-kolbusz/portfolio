'use client'

import { type ComponentProps, forwardRef, useMemo } from 'react'

import { useLocale } from 'next-intl'
import NextLink from 'next/link'
import { usePathname as useNextPathname, useRouter as useNextRouter } from 'next/navigation'

import { stripLocale } from './hrefs'
import { type Locale } from './routing'

type LinkProps = Omit<ComponentProps<typeof NextLink>, 'href' | 'locale'> & {
  href: string
  locale?: Locale
}

type NavigateOptions = { locale?: Locale; scroll?: boolean }

/**
 * Link, usePathname and useRouter with next-intl's surface (unprefixed hrefs, a `locale` option) for a
 * site whose addresses `toHref` builds. Two sites share this app (owner, 2026-12-04): the new one at
 * /<locale> and the old one at /legacy/<locale>; next-intl's own helpers know only the first.
 */
export function createPrefixedNavigation(toHref: (href: string, locale: string) => string) {
  const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
    { href, locale, ...rest },
    ref
  ) {
    const current = useLocale()
    return <NextLink ref={ref} href={toHref(href, locale ?? current)} {...rest} />
  })

  function usePathname() {
    return stripLocale(useNextPathname())
  }

  function useRouter() {
    const router = useNextRouter()
    const current = useLocale()
    return useMemo(
      () => ({
        ...router,
        push: (href: string, options?: NavigateOptions) =>
          router.push(toHref(href, options?.locale ?? current), { scroll: options?.scroll }),
        replace: (href: string, options?: NavigateOptions) =>
          router.replace(toHref(href, options?.locale ?? current), { scroll: options?.scroll }),
      }),
      [router, current]
    )
  }

  return { Link, usePathname, useRouter }
}
