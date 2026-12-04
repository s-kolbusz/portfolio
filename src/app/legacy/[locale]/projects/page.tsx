import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { ProjectBook } from '@/components/features/project/project-book/project-book'
import { ProjectCardStack } from '@/components/features/project/project-book/project-card-stack'
import { StructuredData } from '@/components/seo/structured-data'
import { getCaseStudies, getProjects } from '@/data/get-projects'
import { LEGACY_BASE } from '@/i18n/hrefs'
import { getLocaleFromParams } from '@/i18n/locale'
import { buildProjectsPageMetadata } from '@/lib/page-metadata'
import { toAbsoluteSiteUrl } from '@/lib/site'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await getLocaleFromParams(params)
  const t = await getTranslations({ locale, namespace: 'projectsBook' })

  return buildProjectsPageMetadata({
    locale,
    title: t('title'),
    description: t('subtitle'),
  })
}

export default async function ProjectsPage({ params }: Props) {
  const locale = await getLocaleFromParams(params)
  const t = await getTranslations({ locale, namespace: 'projectsBook' })

  setRequestLocale(locale)
  const projects = getProjects(locale)
  // The list describes the case studies on this site. Client work is listed on
  // stronypodhale.pl, whose own structured data describes it.
  const caseStudies = getCaseStudies(locale)

  return (
    <main id="main-content">
      <StructuredData
        entries={[
          {
            id: 'projects-list',
            data: {
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              itemListElement: caseStudies.map((project, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                url: toAbsoluteSiteUrl(`${LEGACY_BASE}/${locale}/projects/${project.id}`),
                name: project.title,
              })),
            },
          },
        ]}
      />
      <h1 className="sr-only">{t('title')}</h1>

      {/* Desktop: horizontal book */}
      <div className="hidden lg:block">
        <ProjectBook projects={projects} />
      </div>

      {/* Mobile: vertical card stack */}
      <div className="lg:hidden">
        <ProjectCardStack projects={projects} />
      </div>
    </main>
  )
}
