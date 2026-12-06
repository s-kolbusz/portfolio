import { describe, expect, it } from 'vitest'

import { nextSubpage } from '@/data/subpages'
import en from '@/i18n/messages/en.json'
import pl from '@/i18n/messages/pl.json'

import {
  parseBundleSteps,
  parseCashbookRows,
  parseReceiptLines,
  parseTeamRows,
} from './ready2order-data'

describe('ready2order-data parsers', () => {
  it('validates and parses the real EN and PL ready2orderPage collections', () => {
    for (const messages of [en, pl]) {
      const page = messages.ready2orderPage
      expect(parseReceiptLines(page.receipt.lines)).toHaveLength(4)
      expect(parseBundleSteps(page.bundle.steps)).toHaveLength(4)
      expect(parseCashbookRows(page.cashbook.rows)).toHaveLength(4)
      expect(parseTeamRows(page.team.rows)).toHaveLength(3)
    }
  })

  it('rejects non-arrays, empty arrays, and malformed records', () => {
    expect(() => parseReceiptLines(null)).toThrow(/non-empty array/)
    expect(() => parseReceiptLines([])).toThrow(/non-empty array/)
    expect(() => parseReceiptLines(['bad'])).toThrow(/expected an object/)
    expect(() => parseReceiptLines([{ k: 'Role', v: '' }])).toThrow(/expected a non-empty string/)

    expect(() => parseBundleSteps([{ title: 'Only title' }])).toThrow(/text/)
    expect(() => parseCashbookRows([{ from: 'Sale', to: 42 }])).toThrow(/to/)
    expect(() => parseTeamRows([{ years: 'Frontend', title: 'UI' }])).toThrow(/text/)
  })
})

describe('subpage door chain with ready2order', () => {
  it('links about -> agents -> ready2order -> aspect-preview -> about as built subpages', () => {
    expect(nextSubpage('about')).toEqual({ key: 'agents', href: '/agents', built: true })
    expect(nextSubpage('agents')).toEqual({ key: 'ready2order', href: '/ready2order', built: true })
    expect(nextSubpage('ready2order')).toEqual({
      key: 'aspect-preview',
      href: '/aspect-preview',
      built: true,
    })
    expect(nextSubpage('aspect-preview')).toEqual({ key: 'about', href: '/about', built: true })
  })
})
