'use client'

import { useEffect, useRef } from 'react'

/** how long a part stands still, in screens of scrolling, by part (owner, 2026-11-30: one thing at a
 * time; the plan in the side-session notes, kim-ruch-os-czasu.md) */
const LEN = 1.1
/** the stage is held this far from the screen's top when it fits, or with this much room under it */
const TOP = 0.1
const FOOT = 0.04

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
    window.addEventListener('resize', again)
    still.addEventListener('change', again)
    phone.addEventListener('change', again)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(late)
      ro.disconnect()
      window.removeEventListener('resize', again)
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
