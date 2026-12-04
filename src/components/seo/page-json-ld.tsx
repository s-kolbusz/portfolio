import type { Locale } from '@/i18n/routing'
import { SITE_ORIGIN, toAbsoluteSiteUrl } from '@/lib/site'

import { StructuredData } from './structured-data'

type PageJsonLdProps = {
  /** ProfilePage for the page about the person; WebPage for a page he wrote */
  type: 'ProfilePage' | 'WebPage'
  locale: Locale
  path: string
  name: string
  description: string
}

/**
 * A subpage's own node, joined by @id to the Person and WebSite the layout declares (json-ld.tsx), so the
 * about page is read as Sebastian's profile and the agents page as his writing, not as loose pages.
 */
export function PageJsonLd({ type, locale, path, name, description }: PageJsonLdProps) {
  const url = toAbsoluteSiteUrl(`/${locale}${path}`)
  const person = { '@id': `${SITE_ORIGIN}/#about` }
  const data = {
    '@context': 'https://schema.org',
    '@type': type,
    '@id': url,
    url,
    name,
    description,
    inLanguage: locale,
    isPartOf: { '@id': SITE_ORIGIN },
    ...(type === 'ProfilePage' ? { mainEntity: person } : { author: person }),
  }
  return <StructuredData entries={[{ id: 'page', data }]} />
}
