import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { AspectPage } from '@/components/aspect/aspect-page'
import { getLocaleFromParams } from '@/i18n/locale'

// rough build for the owner's motion check: kept out of search until the page is finished
export const metadata: Metadata = { title: 'aspect-preview', robots: { index: false } }

export default async function AspectPreviewRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  return <AspectPage locale={locale} />
}
