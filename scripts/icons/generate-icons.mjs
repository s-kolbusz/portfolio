// Generates the site's icons into public/ (owner, 2026-12-04): SK as it stands in the site bar, paper on ink,
// Mattone Black, at every size: the tab (favicon.ico, 16/32/48), the phone (180) and the manifest (192/512 and
// a maskable 512). SK with the drop as a full stop was tried and dropped: it read like piczura.com's logo.
// Run: node scripts/icons/generate-icons.mjs (needs Playwright Chromium).
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const font = readFileSync(join(root, 'public/fonts/mattone/Mattone-Black.woff2')).toString('base64')

const INK = '#2b2620'
const PAPER = '#fbf9f4'

/** Runs in the page: draws SK, paper on ink, `k` of the square tall in font size; returns a PNG data URL. */
function draw({ size, k, INK, PAPER }) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const c = cv.getContext('2d')
  c.fillStyle = INK
  c.fillRect(0, 0, size, size)
  const fs = size * k
  c.font = `900 ${fs}px Mattone`
  c.letterSpacing = `${fs * 0.02}px`
  const m = c.measureText('SK')
  c.fillStyle = PAPER
  c.fillText('SK', (size - m.width) / 2, size / 2 + m.actualBoundingBoxAscent / 2)
  return cv.toDataURL('image/png')
}

/** An .ico holding PNG images (supported by every current browser). */
function ico(pngs) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  const entries = []
  let offset = 6 + 16 * pngs.length
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0)
    e.writeUInt8(size >= 256 ? 0 : size, 1)
    e.writeUInt16LE(1, 4)
    e.writeUInt16LE(32, 6)
    e.writeUInt32LE(data.length, 8)
    e.writeUInt32LE(offset, 12)
    entries.push(e)
    offset += data.length
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)])
}

const browser = await chromium.launch()
const page = await browser.newPage()
await page.setContent(
  `<style>@font-face{font-family:Mattone;font-weight:900;src:url(data:font/woff2;base64,${font})}</style>`
)
await page.evaluate(() => document.fonts.load('900 40px Mattone'))

const render = async (size, k = 0.47) => {
  const url = await page.evaluate(draw, { size, k, INK, PAPER })
  return Buffer.from(url.split(',')[1], 'base64')
}

const tab = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await render(size) }))
)
writeFileSync(join(root, 'public/favicon.ico'), ico(tab))
writeFileSync(join(root, 'public/apple-touch-icon.png'), await render(180, 0.4))
writeFileSync(join(root, 'public/icon-192.png'), await render(192, 0.4))
writeFileSync(join(root, 'public/icon-512.png'), await render(512, 0.4))
// maskable: Android may crop to a circle of 80% of the width, so the letters stay well inside it
writeFileSync(join(root, 'public/icon-maskable-512.png'), await render(512, 0.3))

await browser.close()
console.log('icons written to public/')
