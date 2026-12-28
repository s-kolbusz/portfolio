/**
 * Records the LinkedIn demo: kolbusz.xyz, then a click through to stronypodhale.pl.
 *
 *   node scripts/record-demo.mjs            → linkedin-demo.mp4 in the current directory
 *
 * The liquid needs a GPU to run at full speed, so the page does not run in real time here. Its clock
 * (timers, animation frames, CSS animations, videos and the physics workers) is stepped by exactly
 * one 60 fps frame, that frame is captured, and only then does time move on. The film is smooth on
 * any machine; a slow one only takes longer.
 *
 * Needs `ffmpeg` on the PATH. Options, as environment variables: OUT (the file), WORK (a folder for
 * the frames, kept; by default a temporary one, removed),
 * REUSE=1 (encode the frames already in WORK), ONLY=portfolio|studio with FROM / TO in seconds (test frames only).
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { chromium } from 'playwright'

const FPS = Number(process.env.FPS ?? 60)
const SIZE = 1280
const OUT = path.resolve(process.env.OUT ?? 'linkedin-demo.mp4')
const { ONLY } = process.env
const FROM = Number(process.env.FROM ?? 0)
const TO = Number(process.env.TO ?? Infinity)

/** the studio's page rises over the portfolio for this long, in seconds */
const RISE = 0.9
/** a cut inside a page dissolves for this long, in seconds */
const DISSOLVE = 0.45

/**
 * One leg per line: scroll to `y` (px) in `move` seconds, then stay for `hold` seconds.
 * `from` cuts there first, under a short dissolve: the page jumps and runs `settle` seconds unseen.
 * `mouse` glides the pointer to a point or to a selector's centre during the hold; `click` presses there.
 */
const FILMS = {
  portfolio: {
    url: 'https://kolbusz.xyz',
    locale: 'en-GB',
    lead: 1.6, // seconds run before the film starts: the loader's letters are filled
    legs: [
      // every leg starts on a beat of 100 bpm (0.6 s), and the click lands on one, for a track under it;
      // no leg is faster than the first, about 2300 px a second: quicker reads as fast-forward
      { y: 0, move: 0, hold: 2.4 },
      { y: 4700, move: 2.1, hold: 1.5 }, // the liquid becomes the sheet, stronypodhale.pl surfaces
      { from: 8050, settle: 1, y: 11950, move: 2.4, hold: 0.6 }, // ready2order: −50%
      { from: 14700, settle: 0.8, y: 17900, move: 1.7, hold: 0.7 }, // how I work: by myself
      { from: 21900, settle: 0.6, y: 22800, move: 0.7, hold: 0.5 }, // no templates
      { y: 27900, move: 3, hold: 0.6 }, // piczura.com: Dubai Fashion Week
      { y: 29500, move: 1.4, hold: 0.4 }, // piczura.com: Verdi Gala
      { y: 35070, move: 3.2, hold: 1.1 + RISE, mouse: '.cl-see', click: 1 }, // prices, the way out
    ],
  },
  studio: {
    url: 'https://stronypodhale.pl',
    locale: 'pl-PL',
    lead: 0,
    legs: [
      { y: 0, move: 0, hold: RISE + 0.3 },
      { y: 3440, move: 1.6, hold: 1.3 },
    ],
  },
}

/** Runs in the page and in its workers: time stands still until __step moves it. */
function virtualClock() {
  const g = globalThis
  const inPage = typeof document !== 'undefined'
  const epoch = Date.now()
  let now = 0
  let id = 1
  const timers = new Map()
  let frames = new Map()
  const RealDate = Date
  g.Date = class extends RealDate {
    constructor(...a) {
      if (a.length) super(...a)
      else super(epoch + now)
    }
    static now() {
      return epoch + Math.floor(now)
    }
  }
  performance.now = () => now
  const add = (every) =>
    function (fn, ms, ...args) {
      const wait = Math.max(0, Number(ms) || 0)
      timers.set(++id, { fn, args, at: now + wait, every: every ? Math.max(4, wait) : 0 })
      return id
    }
  g.setTimeout = add(false)
  g.setInterval = add(true)
  g.clearTimeout = g.clearInterval = (i) => void timers.delete(i)
  if (inPage) {
    g.requestAnimationFrame = (fn) => (frames.set(++id, fn), id)
    g.cancelAnimationFrame = (i) => void frames.delete(i)
  }
  const guard = (fn, ...a) => {
    try {
      if (typeof fn === 'function') fn(...a)
    } catch (e) {
      console.error(e)
    }
  }
  const advance = (to) => {
    for (let n = 0; n < 2000; n++) {
      let next = null
      for (const [i, t] of timers) if (t.at <= to && (!next || t.at < next[1].at)) next = [i, t]
      if (!next) break
      const [i, t] = next
      now = Math.max(now, t.at)
      if (t.every) t.at = now + t.every
      else timers.delete(i)
      guard(t.fn, ...t.args)
    }
    now = to
  }
  const channel = new BroadcastChannel('__clock')
  if (!inPage) {
    channel.onmessage = (e) => {
      advance(Math.max(now, e.data))
    }
    return
  }
  g.__step = (ms, y) => {
    const to = now + ms
    if (y != null) window.scrollTo({ top: y, behavior: 'instant' })
    advance(to)
    // CSS animations and transitions: their timeline is held at rate 0, so each is moved by hand
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline || a.playState !== 'running') continue
      a.currentTime = (Number(a.currentTime) || 0) + ms * a.playbackRate
    }
    const run = frames
    frames = new Map()
    for (const fn of run.values()) guard(fn, now)
    for (const v of document.querySelectorAll('video')) {
      if (!v.__held) {
        v.__held = true
        v.playbackRate = 0.0625
      }
    }
    channel.postMessage(now)
  }
}

const CLOCK = `;(${virtualClock})();\n`

/** nearly even speed with soft ends */
const glide = (t) => {
  const r = 0.3 // share of the leg spent speeding up, and slowing down
  const v = 1 / (1 - r)
  if (t < r) return (v * t * t) / (2 * r)
  if (t > 1 - r) return 1 - (v * (1 - t) ** 2) / (2 * r)
  return v * (t - r / 2)
}
const soft = (t) => t * t * t * (t * (t * 6 - 15) + 10)

function scrollAt(legs, t) {
  let y = 0
  for (const leg of legs) {
    y = leg.from ?? y
    if (t < leg.move) return y + (leg.y - y) * glide(t / leg.move)
    t -= leg.move
    y = leg.y
    if (t < leg.hold) return y
    t -= leg.hold
  }
  return y
}
/** where the film cuts inside a page, on its own time */
function cutsOf(legs) {
  let at = 0
  return legs.flatMap((leg) => {
    const start = at
    at += leg.move + leg.hold
    return leg.from == null ? [] : [{ at: start, from: leg.from, settle: leg.settle ?? 0 }]
  })
}
const lengthOf = (legs) => legs.reduce((s, l) => s + l.move + l.hold, 0)

async function film(browser, name, dir) {
  const { url, locale, lead, legs } = FILMS[name]
  mkdirSync(dir, { recursive: true })
  const context = await browser.newContext({
    viewport: { width: SIZE, height: SIZE },
    locale,
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => console.log(`${name}: page error: ${e.message}`))
  await context.addInitScript(CLOCK)
  const cdp = await context.newCDPSession(page)
  // workers do not get init scripts: put the clock in front of their code
  cdp.on('Fetch.requestPaused', async ({ requestId, responseHeaders = [], responseStatusCode }) => {
    if (responseStatusCode !== 200) return cdp.send('Fetch.continueRequest', { requestId })
    const got = await cdp.send('Fetch.getResponseBody', { requestId })
    const code = Buffer.from(got.body, got.base64Encoded ? 'base64' : 'utf8').toString()
    await cdp.send('Fetch.fulfillRequest', {
      requestId,
      responseCode: 200,
      responseHeaders: responseHeaders.filter((h) => !/^content-(length|encoding)$/i.test(h.name)),
      body: Buffer.from(CLOCK + code).toString('base64'),
    })
  })
  await cdp.send('Fetch.enable', {
    patterns: [{ urlPattern: '*worker*', requestStage: 'Response' }],
  })
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 })
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.addStyleTag({
    content: '::-webkit-scrollbar{display:none}html{scrollbar-width:none}',
  })

  const ms = 1000 / FPS
  const step = (y) => page.evaluate(([d, top]) => globalThis.__step(d, top), [ms, y])
  for (let i = 0; i < lead * FPS; i++) await step(0)

  const total = Math.round(lengthOf(legs) * FPS)
  // pointer moves, in seconds on the film's own time
  const moves = []
  const cuts = cutsOf(legs)
  let at = 0
  for (const leg of legs) {
    at += leg.move
    if (leg.mouse) moves.push({ ...leg, at })
    at += leg.hold
  }
  let pointer = { x: SIZE * 0.72, y: SIZE * 0.86 }
  let path_ = null
  let saved = 0
  for (let i = 0; i < Math.min(total, TO * FPS); i++) {
    const t = i / FPS
    for (const m of moves) {
      if (!path_ && t >= m.at) {
        const box = await page.locator(m.mouse).first().boundingBox()
        if (box)
          path_ = { from: pointer, to: { x: box.x + box.width / 2, y: box.y + box.height / 2 } }
      }
      const k = (t - m.at) / 0.6
      if (path_ && k >= 0 && k <= 1.05) {
        const e = soft(Math.min(1, k))
        pointer = {
          x: path_.from.x + (path_.to.x - path_.from.x) * e,
          y: path_.from.y + (path_.to.y - path_.from.y) * e,
        }
        await page.mouse.move(pointer.x, pointer.y)
      }
      // pressed, not released: the link would open a tab of its own, the cut to it is made in ffmpeg
      if (m.click && Math.round((m.at + m.click) * FPS) === i) await page.mouse.down()
    }
    const cut = cuts.find((c) => Math.round(c.at * FPS) === i)
    if (cut) for (let n = 0; n < cut.settle * FPS; n++) await step(cut.from)
    await step(scrollAt(legs, t))
    if (t < FROM) continue
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 })
    writeFileSync(path.join(dir, `${String(saved++).padStart(5, '0')}.jpg`), shot.data, 'base64')
    if (saved % 120 === 0)
      console.log(`${name}: ${t.toFixed(1)} s of ${(total / FPS).toFixed(1)} s`)
  }
  await context.close()
  return saved
}

const ffmpeg = (args) => {
  const run = spawnSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' })
  if (run.status !== 0) throw new Error(run.error?.message ?? 'ffmpeg failed')
}

const work = process.env.WORK
  ? path.resolve(process.env.WORK)
  : mkdtempSync(path.join(tmpdir(), 'demo-'))
mkdirSync(work, { recursive: true })
const names = ONLY ? [ONLY] : Object.keys(FILMS)
if (!process.env.REUSE) {
  const browser = await chromium.launch()
  try {
    await Promise.all(names.map((name) => film(browser, name, path.join(work, name))))
  } finally {
    await browser.close()
  }
}

if (!ONLY) {
  const cut = lengthOf(FILMS.portfolio.legs) - RISE
  const p = `clip((t-${cut})/${RISE},0,1)`
  const eased = `(${p}*${p}*${p}*(${p}*(${p}*6-15)+10))`
  // the studio's page rises over the portfolio, which moves up a little under it
  const cuts = cutsOf(FILMS.portfolio.legs)
  const frame = (at) => String(Math.round(at * FPS) - 1).padStart(5, '0')
  const graph = [
    // both in RGB before they meet: the frames are full-range JPEGs, and mixing ranges greys the whites
    `[0:v]scale=in_range=pc,format=gbrp,tpad=stop=-1:stop_mode=clone[c0]`,
    // the last frame before each cut stays on top and fades away
    ...cuts.flatMap(({ at }, i) => [
      `[${i + 2}:v]scale=in_range=pc,format=gbrap,fade=out:st=0:d=${DISSOLVE}:alpha=1,setpts=PTS+${at}/TB[f${i}]`,
      `[c${i}][f${i}]overlay=format=gbrp:eof_action=pass[c${i + 1}]`,
    ]),
    `[1:v]scale=in_range=pc,format=gbrp,setpts=PTS+${cut}/TB[b]`,
    `[c${cuts.length}][b]overlay=format=gbrp:x=0:y='H*(1-${eased})':eof_action=endall:enable='gte(t,${cut})',scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`,
  ].join(';')
  const input = (name) => ['-framerate', String(FPS), '-i', path.join(work, name, '%05d.jpg')]
  ffmpeg([
    ...input('portfolio'),
    ...input('studio'),
    ...cuts.flatMap(({ at }) => [
      ...['-loop', '1', '-framerate', String(FPS), '-t', String(DISSOLVE)],
      ...['-i', path.join(work, 'portfolio', `${frame(at)}.jpg`)],
    ]),
    ...['-filter_complex', graph, '-map', '[v]'],
    ...['-t', String(cut + lengthOf(FILMS.studio.legs))],
    ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p'],
    ...['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
    ...['-movflags', '+faststart', OUT],
  ])
  if (!process.env.WORK) rmSync(work, { recursive: true, force: true })
  console.log(`${OUT}: ${(statSync(OUT).size / 1e6).toFixed(1)} MB`)
}
