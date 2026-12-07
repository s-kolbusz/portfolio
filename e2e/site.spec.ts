import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// The redesign took the root on 2026-12-04 (owner): the site lives at /<locale>, the old one at
// /legacy/<locale>, each with its own root layout. The old site's tests are in the other specs.

for (const locale of ['en', 'pl'] as const) {
  test(`/${locale} is indexed, canonical to itself, with hreflang for both locales`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index, follow/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://kolbusz.xyz/${locale}`
    )
    await expect(page.locator('link[rel="alternate"][hreflang="pl"]')).toHaveAttribute(
      'href',
      'https://kolbusz.xyz/pl'
    )
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      'href',
      'https://kolbusz.xyz/en'
    )
  })
}

test('the subpages are indexed at their own addresses', async ({ page }) => {
  for (const path of [
    '/en/about',
    '/pl/agents',
    '/en/ready2order',
    '/pl/ready2order',
    '/en/cv',
    '/pl/cv',
  ]) {
    await page.goto(path)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://kolbusz.xyz${path}`
    )
  }
})

test('the old site lives at /legacy, out of search', async ({ page }) => {
  await page.goto('/legacy/en/services')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://kolbusz.xyz/legacy/en/services'
  )
})

test('old addresses and the /v2 preview move with one 301', async ({ page }) => {
  const moves: [string, string][] = [
    ['/legacy/en/cv', '/en/cv'],
    ['/legacy/pl/cv', '/pl/cv'],
    ['/pl/services', '/legacy/pl/services'],
    ['/en/projects', '/legacy/en/projects'],
    ['/en/projects/ready2order', '/legacy/en/projects/ready2order'],
    ['/v2', '/en'],
    ['/v2/pl', '/pl'],
    ['/v2/en/agents', '/en/agents'],
    ['/legacy', '/legacy/en'],
  ]
  for (const [from, to] of moves) {
    const response = await page.request.get(from, { maxRedirects: 0 })
    expect(response.status(), from).toBe(301)
    expect(response.headers()['location'], from).toBe(to)
  }
})

test('/en has no critical or serious axe violations', async ({ page }) => {
  await page.goto('/en')
  await page.waitForTimeout(1000)
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const blocking = results.violations.filter((v) =>
    ['critical', 'serious'].includes(v.impact ?? '')
  )
  expect(blocking.map((v) => v.id)).toEqual([])
})

test('the menu opens as a dialog, marks where you are and closes with Escape', async ({ page }) => {
  await page.goto('/en')

  const toggle = page.getByRole('button', { name: /^menu$/i })
  await expect(toggle).toBeVisible({ timeout: 15000 })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await toggle.click()
  const menu = page.getByRole('dialog', { name: /menu/i })
  await expect(menu).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')

  const nav = menu.getByRole('navigation', { name: /main navigation/i })
  await expect(nav.getByRole('link', { name: /home/i })).toHaveAttribute('aria-current', 'location')

  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(toggle).toBeFocused()
})

test('the menu switches language at the root and links the CV on the new site', async ({
  page,
}) => {
  await page.goto('/en')
  const toggle = page.getByRole('button', { name: /^menu$/i })
  await expect(toggle).toBeVisible({ timeout: 15000 })
  await toggle.click()

  const menu = page.getByRole('dialog', { name: /menu/i })
  await expect(menu.getByRole('link', { name: 'Polski' })).toHaveAttribute('href', '/pl')
  await expect(menu.getByRole('link', { name: /^cv$/i })).toHaveAttribute('href', '/en/cv')
})

test('the bar links the CV on every page and marks it on the CV', async ({ page }) => {
  await page.goto('/pl/about')
  const bar = page.locator('.site-bar__short')
  await expect(bar.getByRole('link', { name: 'CV' })).toHaveAttribute('href', '/pl/cv')
  await page.goto('/en/cv')
  await expect(bar.getByRole('link', { name: 'CV' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('link', { name: /download cv/i })).toHaveAttribute(
    'href',
    '/cv/Sebastian_Kolbusz_CV.pdf'
  )
})

test('the CV is an A4 sheet that zooms', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/en/cv')
  const stage = page.locator('.cv-stage')
  const zoomIn = page.getByRole('button', { name: 'Zoom in' })
  await expect(zoomIn).toBeVisible()
  const sheet = page.locator('.cv-a4')
  const fitted = (await sheet.boundingBox())!.width
  // the stage leaves the sheet's shadow room on every side, and shows no scrollbars
  const room = await stage.evaluate((el: HTMLElement) => {
    const outer = el.getBoundingClientRect()
    const paper = el.querySelector('.cv-paper')!.getBoundingClientRect()
    return {
      sides: Math.min(paper.left - outer.left, outer.right - paper.right),
      below: outer.bottom - paper.bottom,
      bar: el.offsetWidth - el.clientWidth,
    }
  })
  expect(room.sides).toBeGreaterThanOrEqual(16)
  expect(room.below).toBeGreaterThanOrEqual(40)
  expect(room.bar).toBe(0)
  expect(fitted).toBeLessThanOrEqual(390)
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
  await zoomIn.click()
  await expect.poll(async () => (await sheet.boundingBox())!.width).toBeGreaterThan(fitted * 1.4)
  // the text grows with the sheet: where it ends stays the same share of the sheet's height
  const textShare = () =>
    page.evaluate(() => {
      const sheet = document.querySelector('.cv-a4')!.getBoundingClientRect()
      const last = [...document.querySelectorAll('.cv-doc *')].pop()!.getBoundingClientRect()
      return (last.bottom - sheet.top) / sheet.height
    })
  expect(await textShare()).toBeGreaterThan(0.85)
  // zooming pans inside the stage; the page itself does not get longer
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(pageHeight)
  expect(await stage.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  // at the end of the range the button stays focusable, so the keyboard does not lose its place
  for (let i = 0; i < 3; i++) await zoomIn.click()
  await expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
  await expect(zoomIn).toBeFocused()
  await page.getByRole('button', { name: 'Fit' }).click()
  await expect
    .poll(async () => Math.round((await sheet.boundingBox())!.width))
    .toBe(Math.round(fitted))
})

test('on a wide screen the CV opens as a whole A4 page at the old size', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/en/cv')
  const width = (await page.locator('.cv-a4').boundingBox())!.width
  expect(Math.round(width)).toBe(Math.round((210 / 25.4) * 96 * 1.4))
})

test('menu targets meet WCAG 2.2 minimum size', async ({ page }) => {
  await page.goto('/en')

  const toggle = page.getByRole('button', { name: /^menu$/i })
  await expect(toggle).toBeVisible({ timeout: 15000 })
  await toggle.click()

  const targets = page.locator('#site-menu a, .site-bar button[aria-controls]')
  await expect(page.getByRole('dialog', { name: /menu/i })).toBeVisible()
  await page.waitForTimeout(1600)
  // one read of every target: a boundingBox() call per link waits on each one and, with the menu's
  // canvas running on a slow CI machine, ran past the test timeout
  const boxes = await targets.evaluateAll((elements) =>
    elements
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0 || rect.height > 0)
      .map((rect) => ({ height: rect.height, width: rect.width }))
  )
  expect(boxes.length).toBeGreaterThan(0)

  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(24)
    expect(box.height).toBeGreaterThanOrEqual(24)
  }
})

test('the old site keeps its own shell and its links stay in /legacy', async ({ page }) => {
  await page.goto('/legacy/en')
  await expect(page.locator('.dock-nav').first()).toBeAttached({ timeout: 15000 })
  await expect(page.locator('.site-bar')).toHaveCount(0)
  const nav = page.getByRole('navigation', { name: 'Site navigation' })
  // the CV moved to the new site, so the old one links there
  await expect(nav.getByRole('link', { name: 'CV' })).toHaveAttribute('href', '/en/cv')
  await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/legacy/en')
})

test("the home page's server HTML links to every built subpage, so crawlers find them", async ({
  request,
}) => {
  for (const locale of ['en', 'pl']) {
    const html = await (await request.get(`/${locale}`)).text()
    expect(html).toContain(`href="/${locale}/about"`)
    expect(html).toContain(`href="/${locale}/agents"`)
    expect(html).toContain(`href="/${locale}/ready2order"`)
    expect(html).toContain(`href="/${locale}/aspect-preview"`)
  }
})

test('every page of the new site shares its own card, and the card is served', async ({
  request,
}) => {
  const cards = [
    ['/en', '/og/home.png'],
    ['/pl', '/og/home.png'],
    ['/en/about', '/og/about-en.png'],
    ['/pl/about', '/og/about-pl.png'],
    ['/en/agents', '/og/agents-en.png'],
    ['/pl/agents', '/og/agents-pl.png'],
    ['/en/ready2order', '/og/ready2order-en.png'],
    ['/pl/ready2order', '/og/ready2order-pl.png'],
    ['/en/cv', '/og/cv-en.png'],
    ['/pl/cv', '/og/cv-pl.png'],
    ['/en/aspect-preview', '/og/aspect-preview-en.png'],
    ['/pl/aspect-preview', '/og/aspect-preview-pl.png'],
  ]
  for (const [path, card] of cards) {
    const html = await (await request.get(path)).text()
    expect(html, path).toContain(`<meta property="og:image" content="https://kolbusz.xyz${card}"`)
    expect(html, path).toContain(`<meta name="twitter:image" content="https://kolbusz.xyz${card}"`)
    const image = await request.get(card)
    expect(image.status(), card).toBe(200)
    expect(image.headers()['content-type'], card).toBe('image/png')
  }
})

test('the subpages carry their own schema node, joined to the person', async ({ request }) => {
  const pages = [
    ['/pl/about', 'ProfilePage', 'mainEntity'],
    ['/en/agents', 'WebPage', 'author'],
    ['/en/ready2order', 'WebPage', 'author'],
    ['/pl/ready2order', 'WebPage', 'author'],
  ]
  for (const [path, type, link] of pages) {
    const html = await (await request.get(path)).text()
    const json = html.match(/data-json-ld-id="page"[^>]*>([^<]+)</)?.[1]
    expect(json, path).toBeTruthy()
    const node = JSON.parse(json!)
    expect(node['@type'], path).toBe(type)
    expect(node.url, path).toBe(`https://kolbusz.xyz${path}`)
    expect(node[link], path).toEqual({ '@id': 'https://kolbusz.xyz/#about' })
  }
})
