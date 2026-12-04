import type { Metadata } from 'next'

import type { PortfolioEntry } from '@/data/projects'
import { LEGACY_BASE } from '@/i18n/hrefs'
import { routing, type Locale } from '@/i18n/routing'
import {
  SITE_NAME,
  SITE_SOCIAL_IMAGE_ALT,
  SITE_SOCIAL_IMAGE_PATH,
  SITE_TWITTER_HANDLE,
  toAbsoluteSiteUrl,
} from '@/lib/site'

const OPEN_GRAPH_LOCALE: Record<Locale, string> = {
  en: 'en_US',
  pl: 'pl_PL',
}

const DEFAULT_SOCIAL_IMAGE = {
  url: toAbsoluteSiteUrl(SITE_SOCIAL_IMAGE_PATH),
  width: 1200,
  height: 630,
  alt: SITE_SOCIAL_IMAGE_ALT,
}

/**
 * The old site's share picture: a ready 1200x630 file in its own design. The old site at /legacy is
 * noindex, but its links still get shared.
 */
const LEGACY_SOCIAL_IMAGE = {
  ...DEFAULT_SOCIAL_IMAGE,
  url: toAbsoluteSiteUrl('/images/og-image.png'),
}

function toAbsoluteImageUrl(url: string) {
  if (/^https?:\/\//.test(url)) {
    return url
  }

  return toAbsoluteSiteUrl(url)
}

/**
 * The page's canonical and hreflang addresses. The old site lives at /legacy/<locale> since the redesign
 * took the root (owner, 2026-12-04); it is noindex there, its addresses point at its own pages.
 */
function getMetadataAlternates(path: string, currentLocale: Locale, legacy = false) {
  const languages: Record<string, string> = {}
  const base = legacy ? LEGACY_BASE : ''

  routing.locales.forEach((locale) => {
    // Ensure we generate absolute URLs for each locale
    languages[locale] = toAbsoluteSiteUrl(`${base}/${locale}${path === '/' ? '' : path}`)
  })

  // x-default indicates the fallback URL for unmatched locales (Google recommendation)
  languages['x-default'] = languages[routing.defaultLocale]

  return {
    canonical: languages[currentLocale],
    languages,
  }
}

type LocalizedMetadataInput = {
  locale: Locale
  title: string
  description: string
  path: string
  /** a page of the old site at /legacy/<locale> */
  legacy?: boolean
}

/** A page's own 1200x630 share card (public/og/, made by scripts/og/generate-og.mjs). */
type ShareCard = { path: string; alt: string }

type PageMetadataInput = LocalizedMetadataInput & {
  absoluteTitle?: boolean
  type?: 'website' | 'article'
  images?: Array<string | { url: string; width?: number; height?: number; alt?: string }>
  other?: Metadata['other']
}

type SocialImage = {
  url: string
  width?: number
  height?: number
  alt?: string
}

function getOpenGraphImages(images?: PageMetadataInput['images'], legacy = false): SocialImage[] {
  if (!images || images.length === 0) {
    return [legacy ? LEGACY_SOCIAL_IMAGE : DEFAULT_SOCIAL_IMAGE]
  }

  return images.map((image) => {
    if (typeof image === 'string') {
      return {
        url: toAbsoluteImageUrl(image),
      }
    }

    return {
      ...image,
      url: toAbsoluteImageUrl(image.url),
    }
  })
}

export const MIN_DESCRIPTION_LENGTH = 110
const MAX_DESCRIPTION_LENGTH = 160

/**
 * Trims a description to fit within the max character limit.
 * Tries to break at a word boundary and appends an ellipsis.
 */
function trimDescription(description: string, maxLength = MAX_DESCRIPTION_LENGTH) {
  if (description.length <= maxLength) {
    return description
  }

  const sliced = description.slice(0, maxLength - 1)
  const lastSpace = sliced.lastIndexOf(' ')

  return `${(lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}\u2026`
}

/**
 * Normalises a page description:
 * - Trims to max 160 chars
 * - Returns as-is if already ≥ 110 chars (the minimum for meta descriptions to avoid
 *   the "too short" Ahrefs warning)
 */
function normaliseDescription(description: string) {
  return trimDescription(description.trim())
}

function buildPageMetadata({
  absoluteTitle = false,
  description,
  images,
  legacy,
  locale,
  other,
  path,
  title,
  type = 'website',
}: PageMetadataInput): Metadata {
  const alternates = getMetadataAlternates(path, locale, legacy)
  const openGraphImages = getOpenGraphImages(images, legacy)
  const twitterImages = openGraphImages?.map((image) => image.url) ?? []

  const normalisedDescription = normaliseDescription(description)

  return {
    title: absoluteTitle
      ? {
          absolute: title,
        }
      : title,
    description: normalisedDescription,
    alternates,
    openGraph: {
      type,
      locale: OPEN_GRAPH_LOCALE[locale],
      url: alternates.canonical,
      siteName: SITE_NAME,
      title,
      description: normalisedDescription,
      images: openGraphImages,
    },
    twitter: {
      card: 'summary_large_image',
      creator: SITE_TWITTER_HANDLE,
      title,
      description: normalisedDescription,
      images: twitterImages,
    },
    ...(other ? { other } : {}),
  }
}

function buildProjectMetaDescription(project: PortfolioEntry) {
  return trimDescription(`${project.subtitle}. ${project.tagline}`)
}

export function buildHomePageMetadata({
  locale,
  title,
  description,
  legacy,
}: Omit<LocalizedMetadataInput, 'path'>): Metadata {
  return buildPageMetadata({
    locale,
    title,
    description,
    legacy,
    path: '/',
    absoluteTitle: true,
  })
}

export function buildStaticPageMetadata({
  locale,
  title,
  description,
  path,
  legacy,
  card,
}: LocalizedMetadataInput & { card?: ShareCard }): Metadata {
  return buildPageMetadata({
    locale,
    title,
    description,
    path,
    legacy,
    images: card ? [{ url: card.path, width: 1200, height: 630, alt: card.alt }] : undefined,
  })
}

export function buildCvPageMetadata({
  locale,
  title,
  description,
}: Omit<LocalizedMetadataInput, 'path' | 'legacy'>): Metadata {
  return buildStaticPageMetadata({
    locale,
    title,
    description,
    path: '/cv',
    card: { path: `/og/cv-${locale}.png`, alt: title },
  })
}

export function buildProjectsPageMetadata({
  locale,
  title,
  description,
}: Omit<LocalizedMetadataInput, 'path' | 'legacy'>): Metadata {
  return buildStaticPageMetadata({
    locale,
    title,
    description,
    path: '/projects',
    legacy: true,
  })
}

export function buildServicesPageMetadata({
  locale,
  title,
  description,
}: Omit<LocalizedMetadataInput, 'path' | 'legacy'>): Metadata {
  return buildStaticPageMetadata({
    locale,
    title,
    description,
    path: '/services',
    legacy: true,
  })
}

type ProjectDetailMetadataInput = {
  locale: Locale
  slug: string
  project: PortfolioEntry
  categoryLabel: string
}

export function buildProjectDetailPageMetadata({
  locale,
  slug,
  project,
  categoryLabel,
}: ProjectDetailMetadataInput): Metadata {
  return buildPageMetadata({
    locale,
    title: project.title,
    description: buildProjectMetaDescription(project),
    path: `/projects/${slug}`,
    legacy: true,
    type: 'article',
    images: [project.heroImage],
    other: {
      'article:section': categoryLabel,
    },
  })
}
