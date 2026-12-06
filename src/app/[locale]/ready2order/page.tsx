import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { Ready2orderPage } from '@/components/ready2order/ready2order-page'
import { PageJsonLd } from '@/components/seo/page-json-ld'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildStaticPageMetadata } from '@/lib/page-metadata'

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const locale = await getLocaleFromParams(props.params)
  const t = await getTranslations({ locale, namespace: 'ready2orderPage' })
  return buildStaticPageMetadata({
    locale,
    title: t('meta_title'),
    description: t('meta_description'),
    path: '/ready2order',
    card: { path: `/og/ready2order-${locale}.png`, alt: t('title') },
  })
}

export default async function Ready2orderRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'ready2orderPage' })
  return (
    <>
      <PageJsonLd
        type="WebPage"
        locale={locale}
        path="/ready2order"
        name={t('meta_title')}
        description={t('meta_description')}
      />
      <Ready2orderPage locale={locale} />
    </>
  )
}
