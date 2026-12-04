'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'

import { useTranslations } from 'next-intl'

import { A4_WIDTH, fitCap, STEPS } from './cv-fit'

/**
 * The CV as a sheet of A4 at every width (owner, 2026-12-04): the sheet is fitted to the width it has, and
 * can be zoomed in steps; a zoomed sheet pans sideways inside its stage. The document inside (children)
 * is the generated one and is not touched here; the zoom scales it as a whole, as print preview does.
 */
export function CvSheet({ children }: { children: ReactNode }) {
  const t = useTranslations('cv')
  const stageRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<number | null>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => setFit(Math.min(stage.clientWidth / A4_WIDTH, fitCap(window.innerWidth)))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  // before the first measure the stylesheet's own sizes hold (cv.css), so the sheet shows without script
  const scale = fit === null ? undefined : fit * STEPS[step]

  // zooming keeps the middle of what is in view in the middle
  const zoomTo = (next: number) => {
    const stage = stageRef.current
    if (!stage || next === step || next < 0 || next >= STEPS.length) return
    const middle = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth
    setStep(next)
    requestAnimationFrame(() => {
      stage.scrollLeft = middle * stage.scrollWidth - stage.clientWidth / 2
    })
  }

  return (
    <div className="cv-sheet" data-zoomed={step > 0 || undefined}>
      <div className="cv-zoom" role="group" aria-label={t('zoom')}>
        <button
          type="button"
          onClick={() => zoomTo(step - 1)}
          aria-disabled={step === 0}
          aria-label={t('zoomOut')}
        >
          −
        </button>
        <output aria-live="polite">{Math.round(STEPS[step] * 100)}%</output>
        <button
          type="button"
          onClick={() => zoomTo(step + 1)}
          aria-disabled={step === STEPS.length - 1}
          aria-label={t('zoomIn')}
        >
          +
        </button>
        <button
          type="button"
          className="cv-zoom__fit"
          onClick={() => zoomTo(0)}
          aria-disabled={step === 0}
        >
          {t('fit')}
        </button>
      </div>
      {/* a zoomed sheet scrolls sideways here natively, not through the smooth scroller */}
      {/* zoomed, it takes keyboard focus so the arrow keys pan it */}
      <div
        ref={stageRef}
        className="cv-stage"
        data-lenis-prevent={step > 0 || undefined}
        tabIndex={step > 0 ? 0 : undefined}
        role={step > 0 ? 'region' : undefined}
        aria-label={step > 0 ? t('title') : undefined}
      >
        {/* the inline script in cv-page.tsx sizes this before hydration, so React leaves its style be */}
        <div
          className="cv-paper"
          style={scale ? { zoom: scale } : undefined}
          suppressHydrationWarning
        >
          {children}
        </div>
      </div>
    </div>
  )
}
