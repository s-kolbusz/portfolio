// Generates the site's icons into public/ (owner, 2026-12-04):
// - the browser tab (favicon.ico, 16/32/48 px): SK as it stands in the site bar, paper on ink, Mattone Black;
// - the phone and the manifest (180/192/512 px, plus a maskable 512): the same SK with the hero's real drop
//   as its full stop. At tab sizes the drop shrank to a few green pixels, so the tab keeps plain SK.
// scripts/icons/drop.png is the drop cut out of a live hero render (text switched off, paper keyed out), so
// the icon needs no WebGL to rebuild. Run: node scripts/icons/generate-icons.mjs (needs Playwright Chromium).
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const font = readFileSync(join(root, 'public/fonts/mattone/Mattone-Black.woff2')).toString('base64')
const drop = readFileSync(join(root, 'scripts/icons/drop.png')).toString('base64')

const INK = '#2b2620'
const PAPER = '#fbf9f4'

/** Runs in the page: draws one icon and returns it as a PNG data URL. */
function draw({ size, drop, group, INK, PAPER }) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const c = cv.getContext('2d')
  c.fillStyle = INK
  c.fillRect(0, 0, size, size)
  const setFont = (fs) => {
    c.font = `900 ${fs}px Mattone`
    c.letterSpacing = `${fs * 0.02}px`
    return c.measureText('SK')
  }
  if (!drop) {
    // plain SK, as large as reads at 16 px
    const m = setFont(size * 0.47)
    c.fillStyle = PAPER
    c.fillText('SK', (size - m.width) / 2, size / 2 + m.actualBoundingBoxAscent / 2)
    return cv.toDataURL('image/png')
  }
  // SK with the drop as its full stop, the whole group fitted to `group` of the square's width
  const drK = 0.5
  const gapK = 0.08
  let fs = size * 0.4
  let m = setFont(fs)
  fs *= (size * group) / (m.width + fs * (gapK + drK))
  m = setFont(fs)
  const asc = m.actualBoundingBoxAscent
  const dr = fs * drK
  const gap = fs * gapK
  const x = (size - (m.width + gap + dr)) / 2
  const y = size / 2 + asc / 2
  c.fillStyle = PAPER
  c.fillText('SK', x, y)
  c.imageSmoothingQuality = 'high'
  c.drawImage(window.DROP, x + m.width + gap, y - dr * 0.95, dr, dr)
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
await page.evaluate(async (src) => {
  await document.fonts.load('900 40px Mattone')
  const im = new Image()
  im.src = src
  await im.decode()
  window.DROP = im
}, `data:image/png;base64,${drop}`)

const render = async (size, opts = {}) => {
  const url = await page.evaluate(draw, { size, drop: false, group: 0.84, INK, PAPER, ...opts })
  return Buffer.from(url.split(',')[1], 'base64')
}

const tab = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await render(size) }))
)
writeFileSync(join(root, 'public/favicon.ico'), ico(tab))
writeFileSync(join(root, 'public/apple-touch-icon.png'), await render(180, { drop: true }))
writeFileSync(join(root, 'public/icon-192.png'), await render(192, { drop: true }))
writeFileSync(join(root, 'public/icon-512.png'), await render(512, { drop: true }))
// maskable: Android may crop to a circle of 80% of the width, so the group stays well inside it
writeFileSync(
  join(root, 'public/icon-maskable-512.png'),
  await render(512, { drop: true, group: 0.6 })
)

await browser.close()
console.log('icons written to public/')
