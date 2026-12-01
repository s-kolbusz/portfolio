'use client'

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'

import { screenH } from './screen'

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
    let raf = 0
    let last = -1
    const write = () => {
      raf = 0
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
    write()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reduced.addEventListener('change', schedule)
    pinned.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reduced.removeEventListener('change', schedule)
      pinned.removeEventListener('change', schedule)
    }
  }, [pin, pinWhen, at, doneAt])

  return (
    <div ref={ref} className={className} style={style} {...rest}>
      {children}
    </div>
  )
}
