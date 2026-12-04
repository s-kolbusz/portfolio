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
        '`?analityka=wylacz`',
        '`?analityka=wlacz`',
        'office@kolbusz.xyz',
        '7361751010',
      ]) {
        expect(text, `${locale}: ${fact}`).toContain(fact)
      }
    }
  })

  it('keeps the meta description within what search results show', () => {
    for (const locale of ['en', 'pl']) {
      expect(getPrivacy(locale).meta_description.length).toBeLessThanOrEqual(160)
    }
  })
})
