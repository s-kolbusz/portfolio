import { describe, expect, it } from 'vitest'

import { getProject } from '@/data/get-projects'
import enMessages from '@/i18n/messages/en.json'

import {
  buildCvPageMetadata,
  buildHomePageMetadata,
  buildProjectDetailPageMetadata,
  buildProjectsPageMetadata,
  buildServicesPageMetadata,
  buildStaticPageMetadata,
  MIN_DESCRIPTION_LENGTH,
} from './page-metadata'

describe('page metadata', () => {
  it('gives a subpage its own share card when it has one', () => {
    const metadata = buildStaticPageMetadata({
      locale: 'pl',
      title: 'Kim jestem',
      description: 'x'.repeat(MIN_DESCRIPTION_LENGTH),
      path: '/about',
      card: { path: '/og/about-pl.png', alt: 'Nie wierzę na słowo.' },
    })
    const card = {
      url: 'https://kolbusz.xyz/og/about-pl.png',
      width: 1200,
      height: 630,
      alt: 'Nie wierzę na słowo.',
    }

    expect(metadata.openGraph?.images).toEqual([card])
    expect(metadata.twitter?.images).toEqual([card.url])
  })

  it('builds home metadata', () => {
    const metadata = buildHomePageMetadata({
      locale: 'en',
      title: enMessages.Metadata.title,
      description: enMessages.Metadata.description,
    })

    expect(metadata).toMatchInlineSnapshot(`
      {
        "alternates": {
          "canonical": "https://kolbusz.xyz/en",
          "languages": {
            "en": "https://kolbusz.xyz/en",
            "pl": "https://kolbusz.xyz/pl",
            "x-default": "https://kolbusz.xyz/en",
          },
        },
        "description": "Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.",
        "openGraph": {
          "description": "Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.",
          "images": [
            {
              "alt": "Sebastian Kolbusz",
              "height": 630,
              "url": "https://kolbusz.xyz/og/home.png",
              "width": 1200,
            },
          ],
          "locale": "en_US",
          "siteName": "Sebastian Kolbusz",
          "title": "Sebastian Kolbusz | Creative Developer · Full-stack Engineer",
          "type": "website",
          "url": "https://kolbusz.xyz/en",
        },
        "title": {
          "absolute": "Sebastian Kolbusz | Creative Developer · Full-stack Engineer",
        },
        "twitter": {
          "card": "summary_large_image",
          "creator": "@s_kolbusz",
          "description": "Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.",
          "images": [
            "https://kolbusz.xyz/og/home.png",
          ],
          "title": "Sebastian Kolbusz | Creative Developer · Full-stack Engineer",
        },
      }
    `)
  })

  it('builds cv metadata without duplicating the global title suffix', () => {
    const metadata = buildCvPageMetadata({
      locale: 'en',
      title: enMessages.cv.title,
      description: enMessages.Metadata.description,
    })

    expect(metadata).toMatchInlineSnapshot(`
      {
        "alternates": {
          "canonical": "https://kolbusz.xyz/legacy/en/cv",
          "languages": {
            "en": "https://kolbusz.xyz/legacy/en/cv",
            "pl": "https://kolbusz.xyz/legacy/pl/cv",
            "x-default": "https://kolbusz.xyz/legacy/en/cv",
          },
        },
        "description": "Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.",
        "openGraph": {
          "description": "Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.",
          "images": [
            {
              "alt": "Sebastian Kolbusz",
              "height": 630,
              "url": "https://kolbusz.xyz/images/og-image.png",
              "width": 1200,
            },
          ],
          "locale": "en_US",
          "siteName": "Sebastian Kolbusz",
          "title": "Curriculum Vitae",
          "type": "website",
          "url": "https://kolbusz.xyz/legacy/en/cv",
        },
        "title": "Curriculum Vitae",
        "twitter": {
          "card": "summary_large_image",
          "creator": "@s_kolbusz",
          "description": "Sebastian Kolbusz is a frontend developer and designer in Zakopane, Poland. Explore his React, Next.js and TypeScript work, process and CV.",
          "images": [
            "https://kolbusz.xyz/images/og-image.png",
          ],
          "title": "Curriculum Vitae",
        },
      }
    `)
  })

  it('builds projects index metadata without duplicating the global title suffix', () => {
    const metadata = buildProjectsPageMetadata({
      locale: 'en',
      title: enMessages.projectsBook.title,
      description: enMessages.projectsBook.subtitle,
    })

    expect(metadata).toMatchInlineSnapshot(`
      {
        "alternates": {
          "canonical": "https://kolbusz.xyz/legacy/en/projects",
          "languages": {
            "en": "https://kolbusz.xyz/legacy/en/projects",
            "pl": "https://kolbusz.xyz/legacy/pl/projects",
            "x-default": "https://kolbusz.xyz/legacy/en/projects",
          },
        },
        "description": "Selected case studies covering high-performance websites, SaaS interfaces, and digital platforms built with clarity, speed, and measurable outcomes.",
        "openGraph": {
          "description": "Selected case studies covering high-performance websites, SaaS interfaces, and digital platforms built with clarity, speed, and measurable outcomes.",
          "images": [
            {
              "alt": "Sebastian Kolbusz",
              "height": 630,
              "url": "https://kolbusz.xyz/images/og-image.png",
              "width": 1200,
            },
          ],
          "locale": "en_US",
          "siteName": "Sebastian Kolbusz",
          "title": "Selected Work",
          "type": "website",
          "url": "https://kolbusz.xyz/legacy/en/projects",
        },
        "title": "Selected Work",
        "twitter": {
          "card": "summary_large_image",
          "creator": "@s_kolbusz",
          "description": "Selected case studies covering high-performance websites, SaaS interfaces, and digital platforms built with clarity, speed, and measurable outcomes.",
          "images": [
            "https://kolbusz.xyz/images/og-image.png",
          ],
          "title": "Selected Work",
        },
      }
    `)
  })

  it('builds project detail metadata with canonical alternates', () => {
    const project = getProject('zakofy', 'en')
    if (!project) {
      throw new Error('Expected fixture project to exist')
    }

    const metadata = buildProjectDetailPageMetadata({
      locale: 'en',
      slug: project.id,
      project,
      categoryLabel: enMessages.projectsBook.categories[project.category],
    })

    expect(metadata).toMatchInlineSnapshot(`
      {
        "alternates": {
          "canonical": "https://kolbusz.xyz/legacy/en/projects/zakofy",
          "languages": {
            "en": "https://kolbusz.xyz/legacy/en/projects/zakofy",
            "pl": "https://kolbusz.xyz/legacy/pl/projects/zakofy",
            "x-default": "https://kolbusz.xyz/legacy/en/projects/zakofy",
          },
        },
        "description": "Custom Tatra Mountain Offer Platform. Providing a modern digital appearance for mountain tourism with a custom-built offer presentation system.",
        "openGraph": {
          "description": "Custom Tatra Mountain Offer Platform. Providing a modern digital appearance for mountain tourism with a custom-built offer presentation system.",
          "images": [
            {
              "url": "https://kolbusz.xyz/images/projects/zakofy.avif",
            },
          ],
          "locale": "en_US",
          "siteName": "Sebastian Kolbusz",
          "title": "Zakofy",
          "type": "article",
          "url": "https://kolbusz.xyz/legacy/en/projects/zakofy",
        },
        "other": {
          "article:section": "Offer Presentation",
        },
        "title": "Zakofy",
        "twitter": {
          "card": "summary_large_image",
          "creator": "@s_kolbusz",
          "description": "Custom Tatra Mountain Offer Platform. Providing a modern digital appearance for mountain tourism with a custom-built offer presentation system.",
          "images": [
            "https://kolbusz.xyz/images/projects/zakofy.avif",
          ],
          "title": "Zakofy",
        },
      }
    `)
  })

  it('builds services metadata with a canonical-matching social url', () => {
    const metadata = buildServicesPageMetadata({
      locale: 'pl',
      title: 'Tworzenie stron internetowych',
      description:
        'Projektowanie i rozwój wydajnych stron internetowych, landing page oraz aplikacji dla firm.',
    })

    expect(metadata.openGraph).toMatchObject({
      url: 'https://kolbusz.xyz/legacy/pl/services',
      title: 'Tworzenie stron internetowych',
    })
    expect(metadata.twitter).toMatchObject({
      title: 'Tworzenie stron internetowych',
      description:
        'Projektowanie i rozwój wydajnych stron internetowych, landing page oraz aplikacji dla firm.',
    })
  })

  it('builds metadata for auxiliary pages with explicit canonical URLs', () => {
    const metadata = buildStaticPageMetadata({
      locale: 'en',
      title: 'Design System',
      description: 'Internal design-system preview for the Sebastian Kolbusz portfolio.',
      path: '/design',
    })

    expect(metadata.alternates?.canonical).toBe('https://kolbusz.xyz/en/design')
    expect(metadata.openGraph?.url).toBe('https://kolbusz.xyz/en/design')
  })

  it('builds project detail metadata with a search-result-ready description', () => {
    const project = getProject('zakofy', 'en')
    if (!project) {
      throw new Error('Expected fixture project to exist')
    }

    const metadata = buildProjectDetailPageMetadata({
      locale: 'en',
      slug: project.id,
      project,
      categoryLabel: enMessages.projectsBook.categories[project.category],
    })

    expect(metadata.description).toBeDefined()
    expect(metadata.description!.length).toBeGreaterThanOrEqual(110)
    expect(metadata.description!.length).toBeLessThanOrEqual(160)
    expect(metadata.twitter).toMatchObject({
      title: 'Zakofy',
      description: metadata.description,
    })
  })
  it('all locale static pages have descriptions within the 110-160 char SEO window', () => {
    const checks = [
      buildHomePageMetadata({
        locale: 'en',
        title: enMessages.Metadata.title,
        description: enMessages.Metadata.description,
      }),
      buildCvPageMetadata({
        locale: 'en',
        title: enMessages.cv.title,
        description: enMessages.Metadata.description,
      }),
      buildProjectsPageMetadata({
        locale: 'en',
        title: enMessages.projectsBook.title,
        description: enMessages.projectsBook.subtitle,
      }),
      buildServicesPageMetadata({
        locale: 'en',
        title: enMessages.services_page.meta_title,
        description: enMessages.services_page.meta_description,
      }),
    ]

    for (const metadata of checks) {
      const desc = metadata.description!
      expect(desc.length, `Description too short: "${desc}"`).toBeGreaterThanOrEqual(
        MIN_DESCRIPTION_LENGTH
      )
      expect(desc.length, `Description too long: "${desc}"`).toBeLessThanOrEqual(160)
    }
  })

  it('normalises description consistently across metadata, openGraph and twitter fields', () => {
    const longDescription = 'A'.repeat(180)
    const metadata = buildHomePageMetadata({
      locale: 'en',
      title: 'Test',
      description: longDescription,
    })

    expect(metadata.description!.length).toBeLessThanOrEqual(160)
    expect(metadata.description!.endsWith('\u2026')).toBe(true)
    // OG and Twitter should receive the same truncated description
    expect(metadata.openGraph?.description).toBe(metadata.description)
    expect(metadata.twitter?.description).toBe(metadata.description)
  })
})
