'use client'

import { useEffect, useRef } from 'react'

/** how long a part stands still, in screens of scrolling, by part (owner, 2026-11-30: one thing at a
 * time; the plan in the side-session notes, kim-ruch-os-czasu.md) */
const LEN = 1.1
/** the stage is held this far from the screen's top when it fits, or with this much room under it */
const TOP = 0.1
const FOOT = 0.04

/**
 * Window resizes, but not the ones that only change the height on a touch screen: the browser's bar
 * shows and hides as the page scrolls, and measuring every step again in the middle of a swipe made
 * the page restart its motion. Nothing on a phone depends on the screen's height. Returns the
 * cleanup.
 */
export function onResize(cb: () => void) {
  const touch = matchMedia('(pointer: coarse)')
  let width = window.innerWidth
  const resized = () => {
    const sameWidth = window.innerWidth === width
    width = window.innerWidth
    if (!(touch.matches && sameWidth)) cb()
  }
  window.addEventListener('resize', resized)
  return () => window.removeEventListener('resize', resized)
}

let shared: ScrollTimeline | undefined
/** the page's scroll as one timeline, shared by every step on the page (one per animation cost the
 * browser a timeline to track each) */
export function pageTimeline() {
  shared ??= new ScrollTimeline({ source: document.documentElement, axis: 'block' })
  return shared
}

/** where a stop is, once measured: the scroll position it starts at and how long it holds, in px */
export interface StopAt {
  start: number
  len: number
}

/** the stop published on a part (data-ab-stop), or none: phones, reduced motion, no scroll timeline */
export function readStop(path: HTMLElement): StopAt | undefined {
  const [start, len] = (path.dataset.abStop ?? '').split(',').map(Number)
  return Number.isFinite(start) && len > 0 ? { start, len } : undefined
}

/**
 * The page y an element has when its part is not held: inside a held stage the element stands still
 * while the page scrolls, so its box says where it is now, not where the layout put it.
 */
export function pageY(el: Element, rect = el.getBoundingClientRect()) {
  const stage = el.closest<HTMLElement>('.ab-stage')
  const shift = stage
    ? stage.getBoundingClientRect().top - stage.parentElement!.getBoundingClientRect().top
    : 0
  return rect.top + window.scrollY - shift
}

/**
 * Phones (owner, 2026-12-01): no step is timed against the page's scroll there. A part's column is
 * taller than the screen and the iPhone's bar changes the screen's height as the page scrolls, so
 * steps timed in page positions were measured again and again, restarted, and waited hidden on the
 * screen. Instead each thing moves on its own view of the scroll (its way through the screen), which
 * the browser keeps by itself whatever the bar does; the story's order is the column's order. The
 * text rises in CSS on the same kind of view (about.css). Ranges are view ranges: 'entry 60%' is the
 * moment 60% of the subject has come up into the screen, 'cover 50%' when its centre is mid-screen.
 */
export function viewAnim(
  el: Element,
  keys: Keyframe[],
  subject: Element,
  rangeStart: string,
  rangeEnd: string
) {
  return el.animate(keys, {
    fill: 'both',
    timeline: new ViewTimeline({ subject, axis: 'block' }),
    rangeStart,
    rangeEnd,
  } as KeyframeAnimationOptions)
}

/**
 * A stop (owner, 2026-11-30): on wider screens a part stands still while the scroll plays its steps
 * one after another, both ways, then goes on. The stage holds the part's heading and body; its
 * wrapper is made taller by the stop's length, and the stage is sticky inside it. The steps
 * themselves are the parts' own animations on the page's scroll timeline, timed against the stop
 * published here as data-ab-stop and announced with an `ab-stop` event. On phones (the column is
 * taller than the screen), with reduced motion or with no scroll timeline, nothing is held.
 */
export function Stop({ len = LEN }: { len?: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const stage = ref.current?.parentElement
    const wrap = stage?.parentElement
    const path = stage?.closest<HTMLElement>('.ab-path')
    if (!stage || !wrap || !path) return
    if (!('ScrollTimeline' in window)) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const phone = matchMedia('(max-width: 700px)')
    let dead = false
    let said: string | undefined

    const measure = () => {
      if (dead) return
      if (still.matches || phone.matches) {
        wrap.style.removeProperty('height')
        stage.style.removeProperty('top')
        delete path.dataset.abStop
      } else {
        const vh = window.innerHeight
        const H = stage.offsetHeight
        // held with room under it if it fits, but never with its heading under the site's bar: a
        // stage taller than the screen gives up the bottom of its last photo instead
        const bar = document.querySelector<HTMLElement>('.site-bar')?.offsetHeight ?? 0
        const top = Math.round(Math.max(Math.min(TOP * vh, vh - H - FOOT * vh), bar + 0.02 * vh))
        const P = Math.round(len * vh)
        wrap.style.height = `${H + P}px`
        stage.style.top = `${top}px`
        const start = wrap.getBoundingClientRect().top + window.scrollY - top
        path.dataset.abStop = `${Math.round(start)},${P}`
      }
      // the parts measure again only when the stop really changed: the site's bar changes its size
      // as the page scrolls, and measuring in the middle of a scroll catches photos mid-flight
      const now = path.dataset.abStop ?? ''
      if (now === said) return
      said = now
      path.dispatchEvent(new Event('ab-stop'))
    }

    measure()
    let raf = 0
    const again = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    const ro = new ResizeObserver(again)
    ro.observe(stage)
    ro.observe(document.body)
    // the site's bar comes in after the first paint
    const bar = document.querySelector('.site-bar')
    if (bar) ro.observe(bar)
    const late = window.setTimeout(again, 2600)
    document.fonts?.ready.then(again)
    const unResize = onResize(again)
    still.addEventListener('change', again)
    phone.addEventListener('change', again)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(late)
      ro.disconnect()
      unResize()
      still.removeEventListener('change', again)
      phone.removeEventListener('change', again)
      wrap.style.removeProperty('height')
      stage.style.removeProperty('top')
      delete path.dataset.abStop
    }
  }, [len])

  return <span ref={ref} hidden />
}

/**
 * The words of a text rise out of their own lines on the page's scroll (the same rise as about.css,
 * ab-rise), line after line. A line rises where it would on its own as it comes up the screen, but
 * never before `gate`: then the lines held back follow one another `step` apart, each over `dur`.
 * Returns the scroll position where the last line stands.
 */
export function riseLines(
  text: HTMLElement | HTMLElement[],
  run: (el: Element, keys: Keyframe[]) => void,
  o: (s: number) => number,
  {
    gate,
    step,
    dur,
    own,
    held: inStop = false,
  }: { gate: number; step: number; dur: number; own: number; held?: boolean }
) {
  const vh = window.innerHeight
  const ease =
    getComputedStyle(document.documentElement).getPropertyValue('--sp-in').trim() || 'ease-out'
  const words = (Array.isArray(text) ? text : [text]).flatMap((t) => [
    ...t.querySelectorAll<HTMLElement>('.ab-w > span'),
  ])
  // lines by the words' own boxes (their masks do not move)
  const lines = new Map<number, HTMLElement[]>()
  for (const w of words) {
    const y = Math.round(pageY(w.parentElement!))
    const key = [...lines.keys()].find((k) => Math.abs(k - y) < 4) ?? y
    lines.set(key, [...(lines.get(key) ?? []), w])
  }
  let i = 0
  let last = gate
  for (const [y, line] of [...lines].sort((a, b) => a[0] - b[0])) {
    const self = y - 0.92 * vh
    const held = gate + i * step
    // ...but a line held back never waits past the middle of the screen: a word still hidden there, or
    // rising off the top, is worse than two things moving at once (phones, where parts follow closely)
    // (inside a held stage the lines stand still on the screen, so they may wait)
    const s0 = inStop ? Math.max(self, held) : Math.min(Math.max(self, held), self + 0.42 * vh)
    const s1 = s0 + (s0 === self ? own : dur)
    for (const w of line) {
      run(w, [
        { offset: 0, transform: 'translateY(135%)' },
        { offset: o(s0), transform: 'translateY(135%)', easing: ease },
        { offset: o(s1), transform: 'translateY(0%)' },
        { offset: 1, transform: 'translateY(0%)' },
      ])
    }
    last = Math.max(last, s1)
    i++
  }
  return last
}
