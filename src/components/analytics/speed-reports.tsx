'use client'

import { useEffect } from 'react'

import { useReportWebVitals } from 'next/web-vitals'

// How fast each page is for real visitors, in Rustrak's Web Vitals (project 2): LCP, INP, CLS, FCP
// and TTFB. Next measures them already (useReportWebVitals); this only packs one page load's values
// into the event Rustrak reads them from (a `pageload` transaction with `measurements`, as the Sentry
// SDK sends it) and sends it once, when the page is hidden. No Sentry SDK on a normal visit: the
// whole sender is this file.
//
// Same gate as the error reports: only on the live host, outside automation, where the inline
// script in analytics.tsx sets window.__rustrak. Nothing is stored on the device. The page address
// goes without its query string.

type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0]
type Vital = 'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb'

const VITALS: Record<string, Vital> = {
  LCP: 'lcp',
  INP: 'inp',
  CLS: 'cls',
  FCP: 'fcp',
  TTFB: 'ttfb',
}

/** `img#hero.cover` — enough to find the element, no text of the page */
export const describe = (node: unknown): string | undefined => {
  if (!(node instanceof Element)) return undefined
  const id = node.id ? `#${node.id}` : ''
  const classes = [...node.classList]
    .slice(0, 2)
    .map((c) => `.${c}`)
    .join('')
  return `${node.tagName.toLowerCase()}${id}${classes}`
}

/** the element behind a vital, as Rustrak's "Where to start" names it */
const target = (metric: Metric): Record<string, string> => {
  const entries = metric.entries as Array<{
    element?: Element | null
    url?: string
    value?: number
    sources?: Array<{ node?: Node | null }>
  }>
  if (metric.name === 'LCP') {
    const last = entries.at(-1)
    const element = describe(last?.element)
    return {
      ...(element ? { 'lcp.element': element } : {}),
      ...(last?.url ? { 'lcp.url': last.url.split(/[?#]/)[0].slice(0, 200) } : {}),
    }
  }
  if (metric.name === 'CLS') {
    const biggest = [...entries].sort((a, b) => (b.value ?? 0) - (a.value ?? 0))[0]
    const source = describe(biggest?.sources?.[0]?.node)
    return source ? { 'cls.source.1': source } : {}
  }
  return {}
}

const hex = (bytes: number) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

/** the slowest interaction, which INP is */
export type Interaction = { value: number; start: number; op: string; target?: string }

export type PageLoad = {
  vitals: Partial<Record<Exclude<Vital, 'inp'>, number>>
  data: Record<string, string>
  inp?: Interaction
}

// The interaction ops Rustrak reads INP from, by the event behind it (as the Sentry SDK names them).
const OPS: Record<string, string> = {
  click: 'ui.interaction.click',
  pointerdown: 'ui.interaction.click',
  pointerup: 'ui.interaction.click',
  mousedown: 'ui.interaction.click',
  mouseup: 'ui.interaction.click',
  keydown: 'ui.interaction.press',
  keyup: 'ui.interaction.press',
  keypress: 'ui.interaction.press',
}

/** INP as Rustrak takes it: not a value of the page load but a span of its own, the interaction */
export const interaction = (metric: Metric): Interaction => {
  const entry = (
    metric.entries as Array<{ name?: string; startTime?: number; target?: Node | null }>
  )[0]
  return {
    value: metric.value,
    start: entry?.startTime ?? performance.now(),
    op: OPS[entry?.name ?? ''] ?? 'ui.interaction.click',
    target: describe(entry?.target),
  }
}

/**
 * The Sentry envelope Rustrak takes on /api/e: a header line, then the page load as a transaction
 * and, when the visitor interacted, the slowest interaction as a span carrying INP.
 */
export const envelope = (load: PageLoad, page: { path: string; url: string }) => {
  const start = performance.timeOrigin / 1000
  const nav = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined
  // The page load ends when the page has loaded, not when the visitor leaves it.
  const end = start + (nav && nav.loadEventEnd > 0 ? nav.loadEventEnd : performance.now()) / 1000
  const id = hex(16)
  const traceId = hex(16)
  const connection = (navigator as { connection?: { effectiveType?: string } }).connection
  const event = {
    type: 'transaction',
    event_id: id,
    platform: 'javascript',
    transaction: page.path,
    transaction_info: { source: 'url' },
    start_timestamp: start,
    timestamp: end,
    environment: 'production',
    release: process.env.RELEASE,
    contexts: {
      trace: {
        trace_id: traceId,
        span_id: hex(8),
        op: 'pageload',
        status: 'ok',
        data: {
          ...load.data,
          ...(connection?.effectiveType
            ? { effectiveConnectionType: connection.effectiveType }
            : {}),
        },
      },
    },
    measurements: Object.fromEntries(
      Object.entries(load.vitals).map(([name, value]) => [
        name,
        { value, unit: name === 'cls' ? '' : 'millisecond' },
      ])
    ),
    request: { url: page.url, headers: { 'User-Agent': navigator.userAgent } },
    sdk: { name: 'kolbusz.speed-reports', version: '1.0.0' },
  }
  const lines = [
    JSON.stringify({ event_id: id, sent_at: new Date().toISOString() }),
    JSON.stringify({ type: 'transaction' }),
    JSON.stringify(event),
  ]
  if (load.inp) {
    const at = start + load.inp.start / 1000
    lines.push(
      JSON.stringify({ type: 'span' }),
      JSON.stringify({
        trace_id: traceId,
        span_id: hex(8),
        op: load.inp.op,
        // Rustrak names the interaction by its span's description: the element, as for LCP.
        description: load.inp.target ?? '<unknown>',
        start_timestamp: at,
        timestamp: at + load.inp.value / 1000,
        measurements: { inp: { value: load.inp.value, unit: 'millisecond' } },
        data: {
          transaction: page.path,
          environment: 'production',
          ...(process.env.RELEASE ? { release: process.env.RELEASE } : {}),
          'user_agent.original': navigator.userAgent,
          ...(connection?.effectiveType
            ? { effectiveConnectionType: connection.effectiveType }
            : {}),
        },
      })
    )
  }
  return lines.join('\n')
}

// One page load per document: values of later in-app navigations are not a `pageload`.
const load: PageLoad = { vitals: {}, data: {} }
let sent = false

const report = (metric: Metric) => {
  if (!window.__rustrak || metric.navigationType === 'soft-navigation') return
  const name = VITALS[metric.name]
  if (!name || sent) return
  if (name === 'inp') {
    load.inp = interaction(metric)
    return
  }
  load.vitals[name] = metric.value
  Object.assign(load.data, target(metric))
}

export const SpeedReports = () => {
  // Declared before the effect below, so its listeners run first when the page is hidden and the
  // last values (LCP, CLS, INP are final only then) are in before the send.
  useReportWebVitals(report)

  useEffect(() => {
    if (!window.__rustrak) return
    const path = location.pathname
    const url = location.origin + path
    // pagehide too: Safari may close a tab without a visibilitychange.
    const send = (e: Event) => {
      if (sent || (e.type === 'visibilitychange' && document.visibilityState !== 'hidden')) return
      if (Object.keys(load.vitals).length === 0 && !load.inp) return
      sent = true
      const body = envelope(load, { path, url })
      if (!navigator.sendBeacon?.('/api/e', body)) {
        fetch('/api/e', { method: 'POST', body, keepalive: true }).catch(() => {})
      }
    }
    addEventListener('visibilitychange', send)
    addEventListener('pagehide', send)
    return () => {
      removeEventListener('visibilitychange', send)
      removeEventListener('pagehide', send)
    }
  }, [])

  return null
}
