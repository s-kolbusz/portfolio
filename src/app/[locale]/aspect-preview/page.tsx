import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { AspectPage } from '@/components/aspect/aspect-page'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildStaticPageMetadata } from '@/lib/page-metadata'

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const locale = await getLocaleFromParams(props.params)
  const t = await getTranslations({ locale, namespace: 'aspectPage' })
  const meta = buildStaticPageMetadata({
    locale,
    title: t('meta_title'),
    description: t('meta_description'),
    path: '/aspect-preview',
  })
  // kept out of search until the owner approves the page
  return { ...meta, robots: { index: false, follow: true } }
}

export default async function AspectPreviewRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  return <AspectPage locale={locale} />
}
