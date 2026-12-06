import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { AspectPage } from '@/components/aspect/aspect-page'
import { PageJsonLd } from '@/components/seo/page-json-ld'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildStaticPageMetadata } from '@/lib/page-metadata'

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const locale = await getLocaleFromParams(props.params)
  const t = await getTranslations({ locale, namespace: 'aspectPage' })
  return buildStaticPageMetadata({
    locale,
    title: t('meta_title'),
    description: t('meta_description'),
    path: '/aspect-preview',
    card: { path: `/og/aspect-preview-${locale}.png`, alt: t('open_title') },
  })
}

export default async function AspectPreviewRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'aspectPage' })
  return (
    <>
      <PageJsonLd
        type="WebPage"
        locale={locale}
        path="/aspect-preview"
        name={t('meta_title')}
        description={t('meta_description')}
      />
      <AspectPage locale={locale} />
    </>
  )
}
