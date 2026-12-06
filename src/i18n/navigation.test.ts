import { describe, expect, it } from 'vitest'

import { legacyHref, siteHref, stripLocale } from './hrefs'
import { isSitePage } from './site-pages'

describe('site navigation', () => {
  it('keeps the home, its parts and the built subpages at /<locale>', () => {
    expect(siteHref('/', 'pl')).toBe('/pl')
    expect(siteHref('/#contact', 'en')).toBe('/en#contact')
    expect(siteHref('/about', 'pl')).toBe('/pl/about')
    expect(siteHref('/agents', 'en')).toBe('/en/agents')
    expect(siteHref('/ready2order', 'pl')).toBe('/pl/ready2order')
    expect(siteHref('/cv', 'pl')).toBe('/pl/cv')
  })

  it('sends pages only the old design has to /legacy', () => {
    expect(siteHref('/projects/ready2order', 'en')).toBe('/legacy/en/projects/ready2order')
    expect(isSitePage('/projects')).toBe(false)
  })

  it('leaves external addresses alone', () => {
    expect(siteHref('https://stronypodhale.pl/', 'pl')).toBe('https://stronypodhale.pl/')
    expect(legacyHref('https://stronypodhale.pl/', 'pl')).toBe('https://stronypodhale.pl/')
  })
})

describe('legacy navigation', () => {
  it('keeps every page of the old site under /legacy/<locale>', () => {
    expect(legacyHref('/', 'en')).toBe('/legacy/en')
    expect(legacyHref('/#projects', 'pl')).toBe('/legacy/pl#projects')
    expect(legacyHref('/projects', 'en')).toBe('/legacy/en/projects')
  })

  it('sends a page that moved to the new site to its new address', () => {
    expect(legacyHref('/cv', 'en')).toBe('/en/cv')
  })
})

describe('stripLocale', () => {
  it('reports the path without the locale or /legacy/<locale> in front', () => {
    expect(stripLocale('/pl/about')).toBe('/about')
    expect(stripLocale('/en')).toBe('/')
    expect(stripLocale('/legacy/en/projects/x')).toBe('/projects/x')
    expect(stripLocale('/legacy/pl')).toBe('/')
  })
})
