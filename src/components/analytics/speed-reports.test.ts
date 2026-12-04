import { describe as suite, expect, it } from 'vitest'

import { describe, envelope } from './speed-reports'

suite('speed reports', () => {
  it('names an element by tag, id and two classes, never its text', () => {
    const el = document.createElement('img')
    el.id = 'hero'
    el.className = 'cover wide extra'
    el.textContent = 'secret'
    expect(describe(el)).toBe('img#hero.cover.wide')
    expect(describe(null)).toBeUndefined()
  })

  it('packs one page load as the pageload transaction Rustrak reads vitals from', () => {
    const body = envelope(
      {
        vitals: { lcp: 1850, cls: 0.02 },
        data: { 'lcp.element': 'img#hero' },
        inp: { value: 120, start: 2000, op: 'ui.interaction.click', target: 'button.menu' },
      },
      { path: '/en', url: 'https://kolbusz.xyz/en' }
    )
    const [head, item, raw, spanItem, spanRaw] = body.split('\n')
    const event = JSON.parse(raw)
    expect(JSON.parse(item)).toEqual({ type: 'transaction' })
    expect(JSON.parse(head).event_id).toBe(event.event_id)
    expect(event.contexts.trace.op).toBe('pageload')
    expect(event.contexts.trace.span_id).toMatch(/^[0-9a-f]{16}$/)
    expect(event.contexts.trace.trace_id).toMatch(/^[0-9a-f]{32}$/)
    expect(event.contexts.trace.data['lcp.element']).toBe('img#hero')
    expect(event.transaction).toBe('/en')
    expect(event.measurements).toEqual({
      lcp: { value: 1850, unit: 'millisecond' },
      cls: { value: 0.02, unit: '' },
    })
    // INP goes as the interaction's own span, which is where Rustrak reads it from
    const span = JSON.parse(spanRaw)
    expect(JSON.parse(spanItem)).toEqual({ type: 'span' })
    expect(span.op).toBe('ui.interaction.click')
    expect(span.description).toBe('button.menu')
    expect(span.trace_id).toBe(event.contexts.trace.trace_id)
    expect(span.measurements).toEqual({ inp: { value: 120, unit: 'millisecond' } })
    expect(span.data.transaction).toBe('/en')
    expect(span.timestamp - span.start_timestamp).toBeCloseTo(0.12)
    expect(event.request.url).toBe('https://kolbusz.xyz/en')
    expect(event.timestamp).toBeGreaterThanOrEqual(event.start_timestamp)
  })
})
