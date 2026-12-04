import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { AboutPage } from '@/components/about/about-page'
import { PageJsonLd } from '@/components/seo/page-json-ld'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildStaticPageMetadata } from '@/lib/page-metadata'

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const locale = await getLocaleFromParams(props.params)
  const t = await getTranslations({ locale, namespace: 'aboutPage' })
  return buildStaticPageMetadata({
    locale,
    title: t('meta_title'),
    description: t('meta_description'),
    path: '/about',
    card: { path: `/og/about-${locale}.png`, alt: t('title') },
  })
}

export default async function AboutRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'aboutPage' })
  return (
    <>
      <PageJsonLd
        type="ProfilePage"
        locale={locale}
        path="/about"
        name={t('meta_title')}
        description={t('meta_description')}
      />
      <AboutPage locale={locale} />
    </>
  )
}
