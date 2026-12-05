'use client'

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'

import { useTranslations } from 'next-intl'

import { A4_HEIGHT, A4_WIDTH, fitCap, sheetRoom, STEPS } from './cv-fit'

/**
 * The CV as a sheet of A4 at every width (owner, 2026-12-04): the sheet is fitted to the width it has, and
 * can be zoomed in steps. The stage keeps the fitted sheet's height, so zooming never makes the page longer
 * (owner, 2026-12-04: a zoomed sheet had to be scrolled through before the contact): a zoomed sheet pans
 * in both directions inside it, like a page in a PDF viewer. The document inside (children)
 * is the generated one and is not touched here; the zoom scales it as a whole with a
 * transform (cv.css), as print preview does.
 */
export function CvSheet({ children }: { children: ReactNode }) {
  const t = useTranslations('cv')
  const stageRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<number | null>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => setFit(Math.min(sheetRoom(stage) / A4_WIDTH, fitCap(window.innerWidth)))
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
    const middleX = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth
    const middleY = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight
    setStep(next)
    requestAnimationFrame(() => {
      stage.scrollLeft = middleX * stage.scrollWidth - stage.clientWidth / 2
      stage.scrollTop = middleY * stage.scrollHeight - stage.clientHeight / 2
    })
  }

  // with no scrollbars a mouse pans a zoomed sheet by dragging it; touch, trackpad and keys pan natively
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current
    if (!stage || step === 0 || e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop }
    stage.setPointerCapture(e.pointerId)
    stage.dataset.dragging = ''
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current
    if (!stage || !drag.current) return
    stage.scrollLeft = drag.current.left - (e.clientX - drag.current.x)
    stage.scrollTop = drag.current.top - (e.clientY - drag.current.y)
  }
  const endDrag = () => {
    drag.current = null
    if (stageRef.current) delete stageRef.current.dataset.dragging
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
      {/* a zoomed sheet pans here natively, not through the smooth scroller */}
      {/* zoomed, it takes keyboard focus so the arrow keys pan it */}
      <div
        ref={stageRef}
        className="cv-stage"
        data-lenis-prevent={step > 0 || undefined}
        tabIndex={step > 0 ? 0 : undefined}
        role={step > 0 ? 'region' : undefined}
        aria-label={step > 0 ? t('title') : undefined}
        style={fit === null ? undefined : ({ '--cv-h': `${fit * A4_HEIGHT}px` } as CSSProperties)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        suppressHydrationWarning
      >
        {/* the inline script in cv-page.tsx sizes this before hydration, so React leaves its style be */}
        <div
          className="cv-paper"
          style={scale ? ({ '--cv-s': scale } as CSSProperties) : undefined}
          suppressHydrationWarning
        >
          {children}
        </div>
      </div>
    </div>
  )
}
