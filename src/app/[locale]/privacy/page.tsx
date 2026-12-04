import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { PrivacyPage } from '@/components/privacy/privacy-page'
import { getPrivacy } from '@/data/privacy'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildStaticPageMetadata } from '@/lib/page-metadata'

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const locale = await getLocaleFromParams(props.params)
  const privacy = getPrivacy(locale)
  return buildStaticPageMetadata({
    locale,
    title: privacy.meta_title,
    description: privacy.meta_description,
    path: '/privacy',
  })
}

export default async function PrivacyRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  return <PrivacyPage privacy={getPrivacy(locale)} />
}
