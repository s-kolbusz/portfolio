'use client'

import { useEffect } from 'react'

import { useScrollStore } from '@/lib/stores'
import { setWheelFactor } from '@/lib/wheel-speed'

/**
 * Scrolling is heavy while a screen still plays an animation that the scroll would hide before it
 * ends (owner, 2026-11-29: "ja › sprawdzam" on the agents page was scrolled away before it showed).
 * The wheel moves at `factor` of its speed until the finite CSS animations of `until` have finished
 * (or `ms` after this mounts, if nothing matches), then eases back to full speed over `ease` ms. Touch stays native (see smooth-scroller), and reduced motion has nothing to wait for.
 */
export function ScrollBrake({
  until,
  ms,
  factor = 0.18,
  ease = 600,
}: {
  until?: string
  ms: number
  factor?: number
  ease?: number
}) {
  const lenis = useScrollStore((state) => state.lenis)

  useEffect(() => {
    if (!lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // a share of the site's base wheel speed, not of raw speed (see wheel-speed)
    const setWheel = (v: number) => setWheelFactor(lenis, v)
    let released = -1
    let raf = 0
    const step = () => {
      const t = released < 0 ? 0 : performance.now() - released
      const k = Math.min(1, Math.max(0, t / ease))
      setWheel(factor + (1 - factor) * k * k * (3 - 2 * k))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    step()
    // released when the animations it waits for end; the clock is only the fallback
    const release = () => {
      if (released < 0) released = performance.now()
    }
    const fallback = window.setTimeout(release, ms)
    const finite = until
      ? [...document.querySelectorAll<HTMLElement>(until)]
          .flatMap((el) => el.getAnimations())
          .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
      : []
    if (finite.length) {
      window.clearTimeout(fallback)
      void Promise.allSettled(finite.map((a) => a.finished)).then(release)
    }
    return () => {
      window.clearTimeout(fallback)
      cancelAnimationFrame(raf)
      setWheel(1)
    }
  }, [lenis, until, ms, factor, ease])

  return null
}
