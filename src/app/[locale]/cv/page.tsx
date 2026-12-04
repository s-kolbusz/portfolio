import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { CvPage } from '@/components/cv/cv-page'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildCvPageMetadata } from '@/lib/page-metadata'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await getLocaleFromParams(params)
  const t = await getTranslations({ locale, namespace: 'cv' })
  return buildCvPageMetadata({
    locale,
    title: t('title'),
    description: t('metaDescription'),
  })
}

export default async function CvRoute({ params }: Props) {
  const locale = await getLocaleFromParams(params)
  setRequestLocale(locale)
  return <CvPage locale={locale} />
}
