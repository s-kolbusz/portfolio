// Live check of a site's telemetry: run after every deploy, read the table it prints, and act on
// every FAIL. It replaces checking by hand: the owner should not have to open a panel to know
// whether statistics, error reports, page speed, releases and source maps work.
//
//   node scripts/telemetry-check.mjs                 # everything
//   node scripts/telemetry-check.mjs --no-error      # without the test error (see below)
//
// What it does:
//   1. HTTP: the page carries the tracker; the Worker serves Rybbit's script, refuses other Rybbit
//      paths and other methods, and reaches Rustrak (an empty POST answers 400 from Rustrak, never
//      404); no source map is served; the bundles carry debug IDs and the release.
//   2. A real visit (Playwright Chromium, desktop Chrome user agent, webdriver hidden, tagged
//      ?utm_source=telemetry-check so it can be told apart): Rybbit's script and page view go
//      through /api/s and get 200; nothing is stored on the device; a click and leaving the page
//      send the page-speed envelope (pageload + INP span) to /api/e, 200; the opt-out switch stops
//      the script on the next page.
//   3. A test error (unless --no-error): the SDK loads only now and the report goes to /api/e with
//      the release and debug IDs, 200. It lands in the site's production Rustrak project as one
//      issue titled "telemetry-check", grouped across runs: resolve it after reading.
//   4. Rustrak's API, when RUSTRAK_CHECK_TOKEN is set (a read-only token: issues:read,
//      performance:read, releases:read, source-maps:read): the release exists, source maps are
//      uploaded, the test error arrived, and Web Vitals have samples for the page in the last day.
//      Without the token these rows say SKIP. The owner keeps it once in the macOS keychain
//      (`security add-generic-password -a "$USER" -s rustrak-check -w`); the script reads it from
//      there when the variable is not set, so agents' non-interactive shells find it too.
//
// Exit code 1 when any row fails. Needs `playwright` (or `@playwright/test`) with Chromium.
import { execFileSync } from 'node:child_process'

import { chromium } from 'playwright'

// kolbusz.xyz
const SITE = 'https://kolbusz.xyz'
const PAGE = '/' // a page with an image or a heading, so LCP has something to measure
const RUSTRAK = 'https://rustrak.limneidos.com'
const PROJECT = '2' // Rustrak project id
const SITE_ID = 'd0993c88b819' // Rybbit site id
const PACKAGE = 'portfolio' // as in scripts/release.mjs

const withError = !process.argv.includes('--no-error')
const keychain = () => {
  try {
    return execFileSync('security', ['find-generic-password', '-s', 'rustrak-check', '-w'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return undefined
  }
}
const TOKEN =
  process.env.RUSTRAK_CHECK_TOKEN || (process.platform === 'darwin' ? keychain() : undefined)
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'

const rows = []
const row = (name, ok, detail = '') =>
  rows.push({ name, result: ok === null ? 'SKIP' : ok ? 'ok' : 'FAIL', detail })
const status = async (path, init) => {
  try {
    const res = await fetch(SITE + path, {
      ...init,
      headers: { 'user-agent': UA, ...init?.headers },
    })
    return { code: res.status, text: await res.text() }
  } catch (e) {
    return { code: 0, text: String(e) }
  }
}

// 1. HTTP -------------------------------------------------------------------------------------
const html = (await status(PAGE)).text
row(
  'page carries the tracker',
  html.includes('__rustrak') && html.includes(SITE_ID),
  `site id ${SITE_ID}`
)
const script = await status('/api/s/script.js')
row(
  'Worker serves Rybbit script',
  script.code === 200 && script.text.includes('data-site-id'),
  `${script.code}`
)
// auth/get-session answers 200 on Rybbit itself, so a 404 here is the Worker's allowlist
row('Worker refuses other Rybbit paths', (await status('/api/s/auth/get-session')).code === 404)
row('Worker refuses GET on /api/e', (await status('/api/e')).code === 405)
const empty = await status('/api/e', { method: 'POST', body: '' })
row('Worker reaches Rustrak', empty.code === 400, `${empty.code} ${empty.text.slice(0, 60)}`)

const bundles = [...html.matchAll(/<script[^>]+src="([^"]+\.js)(?:\?[^"]*)?"/g)]
  .map((m) => m[1])
  .filter((s) => s.startsWith('/') && !s.startsWith('/api/'))
let debugIds = 0
const checked = Math.min(bundles.length, 20)
let release = null
for (const src of bundles.slice(0, 20)) {
  const body = (await status(src)).text
  if (body.includes('debugId=') || body.includes('_sentryDebugIds') || body.includes('_debugIds'))
    debugIds++
  release ??= body.match(new RegExp(`${PACKAGE}@[0-9a-f]{7,40}`))?.[0] ?? null
}
if (bundles[0]) {
  row('no source map served', (await status(bundles[0] + '.map')).code === 404, bundles[0] + '.map')
}
row(
  'bundles carry debug IDs',
  checked > 0 && debugIds === checked,
  `${debugIds}/${checked} entry bundles`
)

// 2 and 3. A real visit ----------------------------------------------------------------------
const browser = await chromium.launch()
const context = await browser.newContext({ userAgent: UA, viewport: { width: 1280, height: 800 } })
await context.addInitScript(() =>
  Object.defineProperty(navigator, 'webdriver', { get: () => false })
)
const page = await context.newPage()
const seen = []
// On the context, not the page: the speed report is a beacon sent while the page is leaving.
context.on('response', async (res) => {
  const url = new URL(res.url())
  if (url.origin !== new URL(SITE).origin || !url.pathname.startsWith('/api/')) return
  seen.push({ path: url.pathname, status: res.status(), body: res.request().postData() ?? '' })
})
await page.goto(`${SITE}${PAGE}?utm_source=telemetry-check`, { waitUntil: 'load' })
await page.waitForTimeout(3000)
row(
  'Rybbit script through /api/s',
  seen.some((r) => r.path === '/api/s/script.js' && r.status === 200)
)
row(
  'page view sent, 200',
  seen.some((r) => r.path === '/api/s/track' && r.status === 200)
)
// The Worker's allowlist fails silently: any Rybbit call it refuses shows up here.
const refused = seen.filter(
  (r) => r.path.startsWith('/api/s/') && (r.status < 200 || r.status > 299)
)
row(
  'every Rybbit call allowed',
  refused.length === 0,
  refused.map((r) => `${r.path} ${r.status}`).join(', ')
)
// Anything in storage is a claim the privacy policy has to make: only the opt-out flag is expected,
// and not on this visit.
const stored = await page.evaluate(() => [
  ...Object.keys(localStorage),
  ...Object.keys(sessionStorage),
])
row('nothing stored on the device', stored.length === 0, stored.join(','))
// The bundles register their debug IDs (sentry-cli inject: _sentryDebugIds; Turbopack: _debugIds).
// An error report carries them only for frames in those bundles, which a test error thrown from
// here never has, so the registry is what is checked.
const ids = await page.evaluate(
  () => Object.keys(window._sentryDebugIds ?? window._debugIds ?? {}).length
)
row('page registers debug IDs', ids > 0, `${ids}`)

// A click the page takes a while to answer, so INP has an interaction to report (web-vitals skips
// those under ~40 ms).
await page.evaluate(() =>
  document.body.addEventListener(
    'pointerdown',
    () => {
      const t = performance.now()
      while (performance.now() - t < 80);
    },
    { once: true }
  )
)
await page.mouse.click(640, 400)
await page.waitForTimeout(500)

if (withError) {
  const before = seen.length
  await page.evaluate(() =>
    setTimeout(() => {
      throw new Error('telemetry-check')
    })
  )
  await page.waitForTimeout(4000)
  const report = seen
    .slice(before)
    .find((r) => r.path === '/api/e' && r.body.includes('telemetry-check'))
  row('error report sent, 200', report?.status === 200, report ? `${report.status}` : 'no report')
  row('error report has release', !!report && report.body.includes(`${PACKAGE}@`))
  row('error report has breadcrumbs', !!report && report.body.includes('ui.click'))
  release ??= report?.body.match(new RegExp(`${PACKAGE}@[0-9a-f]{7,40}`))?.[0] ?? null
}

const before = seen.length
// Hide the page the way a tab switch does: the speed report goes now. (Navigating away instead
// sends it as a beacon Playwright doesn't reliably see.)
await page.evaluate(() => {
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
})
await page.waitForTimeout(2000)
const speed = seen.slice(before).find((r) => r.path === '/api/e' && r.body.includes('"pageload"'))
row('page-speed report sent, 200', speed?.status === 200, speed ? `${speed.status}` : 'none')
if (speed) {
  row('page speed has vitals', /"(lcp|fcp|ttfb)":\{"value"/.test(speed.body))
  row(
    'page speed has INP span',
    speed.body.includes('ui.interaction.') ? true : null,
    speed.body.includes('ui.interaction.') ? '' : 'no INP this run (browser reported none)'
  )
}

const optOut = await browser.newContext({ userAgent: UA })
await optOut.addInitScript(() =>
  Object.defineProperty(navigator, 'webdriver', { get: () => false })
)
const p2 = await optOut.newPage()
let fetched = false
p2.on('request', (r) => {
  if (r.url().includes('/api/s/script.js')) fetched = true
})
// Control in the same context: without the flag the script loads, so its absence below means something.
await p2.goto(`${SITE}${PAGE}?utm_source=telemetry-check`, { waitUntil: 'load' })
await p2.waitForTimeout(2000)
const loadsWithout = fetched
await p2.goto(`${SITE}${PAGE}?analityka=wylacz`, { waitUntil: 'load' })
fetched = false
await p2.goto(`${SITE}${PAGE}`, { waitUntil: 'load' })
await p2.waitForTimeout(2000)
row(
  'opt-out stops the script',
  loadsWithout && !fetched,
  loadsWithout ? '' : 'script did not load even without the flag'
)
await browser.close()

// 4. Rustrak's API ---------------------------------------------------------------------------
const api = async (path) => {
  try {
    const res = await fetch(RUSTRAK + path, { headers: { Authorization: `Bearer ${TOKEN}` } })
    return { code: res.status, json: res.ok ? await res.json().catch(() => null) : null }
  } catch (error) {
    // a network failure is a FAIL row, not a crash that hides the table
    return { code: String(error.cause?.code ?? error.message), json: null }
  }
}
if (!TOKEN) {
  for (const name of [
    'release in Rustrak',
    'source maps in Rustrak',
    'test error in Rustrak',
    'Web Vitals in Rustrak',
  ])
    row(name, null, 'RUSTRAK_CHECK_TOKEN not set')
} else {
  if (release) {
    // Rustrak has no single-release GET (404 even for one that exists): read the list.
    const r = await api(`/api/0/projects/_/${PROJECT}/releases/`)
    const listed = Array.isArray(r.json) && r.json.some((x) => x.version === release)
    row('release in Rustrak', listed, `${release} → ${r.code}${listed ? '' : ', not in the list'}`)
  } else row('release in Rustrak', false, 'no release name found in the bundles or the report')
  const maps = await api(`/api/0/projects/_/${PROJECT}/files/source-maps/`)
  // The list is by debug ID, not by release: it proves an upload happened, the release row above
  // and readable frames in the test error prove it was this build's.
  // Rustrak answers { data: [...] }, one entry per file (bundle and map share a debug ID).
  const files = Array.isArray(maps.json) ? maps.json : (maps.json?.data ?? [])
  row(
    'source maps in Rustrak',
    maps.code === 200 && files.length > 0,
    `${maps.code}, ${files.length} files`
  )
  if (withError) {
    let found = false
    for (let i = 0; i < 6 && !found; i++) {
      const issues = await api(`/api/projects/${PROJECT}/issues?query=telemetry-check`)
      found = JSON.stringify(issues.json ?? '').includes('telemetry-check')
      if (!found) await new Promise((r) => setTimeout(r, 10_000))
    }
    row('test error in Rustrak', found)
  }
  // Page loads are digested in the background: give them a minute.
  let samples = null
  for (let i = 0; i < 6; i++) {
    samples = await api(`/api/projects/${PROJECT}/web-vitals/samples?period=24h`)
    // This run's own page load, by its release, when the samples carry it; else any from the host.
    const text = JSON.stringify(samples.json ?? '')
    if (
      samples.code === 200 &&
      (release ? text.includes(release) : text.includes(new URL(SITE).hostname))
    )
      break
    await new Promise((r) => setTimeout(r, 10_000))
  }
  const text = JSON.stringify(samples?.json ?? '')
  const mine = release && text.includes(release)
  // With a release name only this build's own samples count: another visit's would hide a broken sender.
  const ok = samples?.code === 200 && (release ? mine : text.includes(new URL(SITE).hostname))
  row(
    'Web Vitals in Rustrak',
    ok,
    mine ? 'this release' : release ? 'none from this release' : 'host only: may be another visit'
  )
}

console.table(rows)
if (rows.some((r) => r.result === 'FAIL')) process.exit(1)
