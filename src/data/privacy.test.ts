import { describe, expect, it } from 'vitest'

import { getPrivacy } from './privacy'

const IDS = [
  'who',
  'contact',
  'processors',
  'statistics',
  'errors',
  'retention',
  'storage',
  'rights',
]

describe('privacy policy', () => {
  it('has the same parts, in the same order, in both languages', () => {
    for (const locale of ['en', 'pl']) {
      expect(getPrivacy(locale).sections.map((s) => s.id)).toEqual(IDS)
    }
  })

  it('names what the code relies on in both languages', () => {
    for (const locale of ['en', 'pl']) {
      const text = JSON.stringify(getPrivacy(locale))
      for (const fact of [
        'Rybbit',
        'Rustrak',
        'Vercel',
        'Cloudflare',
        'OVH',
        'NEXT_LOCALE',
        'office@kolbusz.xyz',
        '7361751010',
      ]) {
        expect(text, `${locale}: ${fact}`).toContain(fact)
      }
    }
  })

  it('does not describe the opt-out switch (owner, 2026-12-04)', () => {
    for (const locale of ['en', 'pl']) {
      expect(JSON.stringify(getPrivacy(locale))).not.toContain('analityka')
    }
  })

  it('gives no fixed retention for statistics and reports (owner, 2026-12-04)', () => {
    for (const locale of ['en', 'pl']) {
      const text = JSON.stringify(getPrivacy(locale).sections.find((s) => s.id === 'retention'))
      expect(text).not.toMatch(/24|90/)
    }
  })

  it('keeps the meta description within what search results show', () => {
    for (const locale of ['en', 'pl']) {
      expect(getPrivacy(locale).meta_description.length).toBeLessThanOrEqual(160)
    }
  })
})
