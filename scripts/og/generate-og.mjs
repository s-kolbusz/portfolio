// Generates the share cards (og:image, 1200×630) into public/og/ (owner, 2026-12-04): the hero's contour
// lines on paper and one line of Mattone Black, nothing else. Home carries the name; each subpage carries its
// own headline, read from the messages, with the name small beneath it. A liquid drop on the card was tried
// twice (a still drop, then a refracting one over the name) and dropped: still, it loses what makes it work.
// Run: node scripts/og/generate-og.mjs (needs Playwright Chromium).
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = (path) => readFileSync(join(root, path))
const font = read('public/fonts/mattone/Mattone-Black.woff2').toString('base64')
// cut from the hero's live render (2x frame, x 1900-2880, y 0-515), where no drop lies
const contours = read('scripts/og/contours.png').toString('base64')
const messages = {
  en: JSON.parse(read('src/i18n/messages/en.json')),
  pl: JSON.parse(read('src/i18n/messages/pl.json')),
}

const NAME = 'Sebastian Kolbusz'
const cards = [
  { file: 'home.png', title: 'Sebastian<br>Kolbusz', size: 108 },
  ...['en', 'pl'].flatMap((locale) => [
    {
      file: `about-${locale}.png`,
      title: messages[locale].aboutPage.title.replace("'", '’'),
      size: 92,
      name: NAME,
    },
    {
      file: `agents-${locale}.png`,
      title: messages[locale].agentsPage.title,
      size: 84,
      name: NAME,
    },
    {
      file: `ready2order-${locale}.png`,
      title: messages[locale].ready2orderPage.title,
      size: 74,
      name: NAME,
    },
    { file: `cv-${locale}.png`, title: messages[locale].cv.title, size: 92, name: NAME },
    {
      file: `aspect-preview-${locale}.png`,
      title: messages[locale].aspectPage.open_title,
      size: 84,
      name: NAME,
    },
  ]),
]

const html = ({ title, size, name }) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Mattone;font-weight:900;src:url(data:font/woff2;base64,${font})}
html,body{margin:0}
.card{position:relative;width:1200px;height:630px;overflow:hidden;background:#fbf9f4;color:#2b2620;
  background-image:url(data:image/png;base64,${contours});background-size:1200px 630px}
.text{position:absolute;inset:0 90px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
h1{margin:0;font:900 ${size}px/1.04 Mattone;letter-spacing:-0.01em;text-wrap:balance}
p{margin:${size * 0.42}px 0 0;font:900 26px/1 Mattone;letter-spacing:0.02em}
</style></head><body><div class="card" id="card"><div class="text"><h1>${title}</h1>${name ? `<p>${name}</p>` : ''}</div></div></body></html>`

const out = join(root, 'public/og')
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const card of cards) {
  await page.setContent(html(card))
  await page.evaluate(() => document.fonts.load('900 40px Mattone'))
  await page.locator('#card').screenshot({ path: join(out, card.file) })
}
await browser.close()
console.log(`${cards.length} cards written to public/og/`)
