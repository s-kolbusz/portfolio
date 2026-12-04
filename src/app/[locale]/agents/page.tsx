import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { AgentsPage } from '@/components/agents/agents-page'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildStaticPageMetadata } from '@/lib/page-metadata'

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const locale = await getLocaleFromParams(props.params)
  const t = await getTranslations({ locale, namespace: 'agentsPage' })
  return buildStaticPageMetadata({
    locale,
    title: t('meta_title'),
    description: t('meta_description'),
    path: '/agents',
    card: { path: `/og/agents-${locale}.png`, alt: t('title') },
  })
}

export default async function AgentsRoute(props: { params: Promise<{ locale: string }> }) {
  const locale = await getLocaleFromParams(props.params)
  setRequestLocale(locale)
  return <AgentsPage locale={locale} />
}
