import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

import { decodeTerrain } from './terrain'

const hero = join(process.cwd(), 'public/hero')

describe('decodeTerrain', () => {
  it('gives back exactly the numbers of terrain.json', () => {
    const json = JSON.parse(readFileSync(join(hero, 'terrain.json'), 'utf8')) as {
      w: number
      h: number
      start: number[]
      data: number[]
    }
    const raw = gunzipSync(readFileSync(join(hero, 'terrain-1.bin')))
    const t = decodeTerrain(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
    expect([t.w, t.h, ...t.start]).toEqual([json.w, json.h, ...json.start])
    expect(t.data.length).toBe(json.data.length)
    expect(Array.from(t.data)).toEqual(json.data)
  })
})
