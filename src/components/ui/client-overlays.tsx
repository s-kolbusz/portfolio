'use client'

import { useEffect, useState } from 'react'

import dynamic from 'next/dynamic'

import { CaseStudyBackButton } from '@/components/ui/case-study-back-button'
import { ServicesBackButton } from '@/components/ui/services-back-button'
import { SiteNav } from '@/components/ui/site-nav/site-nav'

const CustomCursor = dynamic(
  () => import('@/components/ui/custom-cursor').then((mod) => ({ default: mod.CustomCursor })),
  {
    ssr: false,
  }
)
const SmoothScroller = dynamic(
  () => import('@/components/ui/smooth-scroller').then((mod) => ({ default: mod.SmoothScroller })),
  { ssr: false }
)

// Load overlays in staggered phases to avoid a synchronized burst on the main thread.
// SiteNav is not one of them: it is in the server HTML, so the bar arrives with the page's own entry
// (site-nav.css) instead of popping in later over space kept free for it (owner, 2026-12-05).
// On the home page it stays hidden until the hero's loader is gone.
// Phase 1 (300ms):  SmoothScroller + CustomCursor
// Phase 3 (1200ms): back buttons
export function ClientOverlays() {
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 300)
    const t3 = setTimeout(() => setPhase(3), 1200)
    return () => {
      clearTimeout(t1)
      clearTimeout(t3)
    }
  }, [])

  return (
    <>
      {phase >= 1 && <SmoothScroller />}
      {phase >= 1 && <CustomCursor />}
      <SiteNav />
      {phase >= 3 && <CaseStudyBackButton />}
      {phase >= 3 && <ServicesBackButton />}
    </>
  )
}
