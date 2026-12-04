'use client'

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'

import { screenH } from './screen'
import { onLayout, pageTop } from './touch'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * A part of the agents page whose motion is a function of the scroll: it writes `--p` (0..1) on itself
 * every frame it moves, and the page's CSS turns `--p` into each rule's own motion, so everything plays
 * back when scrolled up and nothing runs on a timer.
 *
 * `pin`: the element is a tall track whose child sticks to the screen (CSS); `--p` runs from the
 * track's top reaching the screen's top to its bottom reaching the screen's bottom. Only where `pinWhen`
 * matches (the same media query the CSS pins under); elsewhere it falls back to `pass`.
 * `pass`: `--p` runs while a line at `at` of the screen's height sweeps over the element, top to bottom.
 * `doneAt`: past this `--p` the element gets `data-done` (for a one-off event, like a stamp landing).
 * Without scripts or with reduced motion `--p` stays 1: every rule stands in its end state.
 */
export function Progress({
  pin = false,
  pinWhen = '(min-width: 701px) and (min-height: 620px)',
  at = 0.75,
  doneAt,
  className,
  style,
  children,
  ...rest
}: {
  pin?: boolean
  pinWhen?: string
  at?: number
  doneAt?: number
  className?: string
  style?: CSSProperties
  children: ReactNode
  'data-sp-stop'?: boolean
  'data-sp-name'?: string
  'data-dark'?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const pinned = matchMedia(pinWhen)
    // touch screens: the browser itself plays --p on the scroll (a scroll-driven CSS animation,
    // agents.css [data-sdt]). On the iPhone the page scrolls on its own thread and a value written
    // from a script trails it, so a pinned screen stood still while its contents shook and jumped
    // (owner, 2026-12-03; the About page learned the same on 2026-12-01)
    const touch = matchMedia('(pointer: coarse)')
    const css = () =>
      touch.matches && !reduced.matches && CSS.supports('animation-timeline: scroll(root)')
    // on the page's scroll at positions in px (agents.css [data-sdt]), measured from the layout and
    // the small viewport: a view of the scroll counted from the current screen height, which moved
    // every rule whenever Safari's bar hid or showed (2026-12-03)
    const place = () => {
      if (!css()) return
      const vh = screenH()
      const top = pageTop(el)
      const h = el.offsetHeight
      const [a, b] =
        pin && pinned.matches ? [top, top + h - vh] : [top - at * vh, top - at * vh + h]
      el.style.setProperty('--sdt-a', `${a.toFixed(1)}px`)
      el.style.setProperty('--sdt-b', `${Math.max(a + 0.1, b).toFixed(1)}px`)
    }
    let raf = 0
    let last = -1
    const write = () => {
      raf = 0
      const byCss = css()
      el.toggleAttribute('data-sdt', byCss)
      el.toggleAttribute('data-sdt-pin', byCss && pin && pinned.matches)
      if (byCss) {
        el.style.removeProperty('--p')
        last = -1
        if (doneAt !== undefined) {
          const q = parseFloat(getComputedStyle(el).getPropertyValue('--agp')) || 0
          el.toggleAttribute('data-done', q >= doneAt)
        }
        return
      }
      let p = 1
      if (!reduced.matches) {
        const r = el.getBoundingClientRect()
        const vh = screenH()
        p =
          pin && pinned.matches
            ? clamp01(-r.top / Math.max(1, r.height - vh))
            : clamp01((vh * at - r.top) / Math.max(1, r.height))
      }
      // ten-thousandths: fine enough that a part crossing the whole screen on a short stretch of scroll
      // does not step (thousandths moved rule 1's paper ~15 px at a time), and still no style work
      // while the part is off screen and its value is not changing
      const q = Math.round(p * 10000) / 10000
      if (q === last) return
      last = q
      el.style.setProperty('--p', String(q))
      if (doneAt !== undefined) el.toggleAttribute('data-done', q >= doneAt)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write)
    }
    el.setAttribute('data-live', '')
    el.style.setProperty('--at', String(at))
    place()
    write()
    void document.fonts.ready.then(place)
    const unResize = onResize(place)
    const unLayout = onLayout(place)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reduced.addEventListener('change', schedule)
    pinned.addEventListener('change', schedule)
    pinned.addEventListener('change', place)
    return () => {
      unResize()
      unLayout()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reduced.removeEventListener('change', schedule)
      pinned.removeEventListener('change', schedule)
      pinned.removeEventListener('change', place)
    }
  }, [pin, pinWhen, at, doneAt])

  return (
    <div ref={ref} className={className} style={style} {...rest}>
      {children}
    </div>
  )
}
