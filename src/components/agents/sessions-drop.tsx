'use client'

import { type CSSProperties, useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'
import {
  type DropsStage,
  startDropsStage,
  supportsDrops,
} from '@/components/canvas/liquid-hero/drops-stage'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

type Pt = { x: number; y: number }

/** one round, in seconds: each small session leaves with its brief, works, comes back with a file */
const ROUND = 11
const TRIPS = [
  { out: 0.6, there: 1.8, home: 3.6, back: 4.8 },
  { out: 5.4, there: 6.6, home: 8.4, back: 9.6 },
]
/** how many returned files the stack shows at most */
const STACK = 3

/**
 * Rule 4, "one session, one topic, one agent" (owner, 2026-11-27): the only liquid on the page, the
 * hero's own. The big drop is the session that keeps the direction. A small drop splits off its edge
 * carrying a slip ("brief"), runs to its job, works there, and comes back carrying a different slip
 * ("a file and a few sentences"), which it leaves on a growing stack beside the big drop.
 * It plays on its own clock while the plate is on screen, not on the scroll: tied to the scroll, a
 * fast scroll skipped the whole idea (owner, same day). With reduced motion nothing splits off; the
 * stack and the labels stand.
 */
export function SessionsDrop({
  say,
  main,
  caps,
  out,
  file,
  brief,
  briefLines,
}: {
  say: string[]
  main: string
  caps: string[]
  out: string
  file: string
  brief: string
  briefLines: string[]
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const holder = holderRef.current
    if (!stage || !holder) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const capEls = Array.from(stage.querySelectorAll<HTMLElement>('[data-cap]'))
    const carried = Array.from(stage.querySelectorAll<HTMLElement>('[data-carry]'))
    const stackEls = Array.from(stage.querySelectorAll<HTMLElement>('[data-stack]'))
    const mainEl = stage.querySelector<HTMLElement>('.ag-r4__main')
    const plate = stage.closest<HTMLElement>('.ag-r4')

    let W = 0
    let H = 0
    let R = 0
    let phone = false
    let home: Pt = { x: 0, y: 0 }
    let radii: number[] = []
    let jobs: Pt[] = []
    const measure = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      phone = W <= 700
      R = phone ? Math.min(W * 0.25, H * 0.14) : Math.min(H * 0.27, W * 0.17)
      // on wide screens the drop keeps to the content column (--ag-w in agents.css), not the screen
      const margin = W * 0.0667
      const colW = Math.min(W - 2 * margin, Math.max(1440, H * 1.5))
      const colX = (W - colW) / 2
      home = phone ? { x: W * 0.6, y: H * 0.5 } : { x: colX + colW * 0.66, y: H * 0.55 }
      radii = [R * 0.3, R * 0.25]
      const sr = stage.getBoundingClientRect()
      // each small drop works just past the end of its caption
      jobs = capEls.map((cap, i) => {
        const r = cap.getBoundingClientRect()
        return { x: r.right - sr.left + radii[i] * 1.8, y: r.top - sr.top + r.height / 2 }
      })
      // the big drop's own label sits on its upper edge; the stack lies by its lower left
      // (on a phone both start from the drop's left side, so nothing runs past the screen's edge)
      if (mainEl) {
        mainEl.style.left = `${phone ? home.x - R * 1.3 : home.x - R * 0.2}px`
        mainEl.style.top = `${home.y - R * (phone ? 1.35 : 1.18)}px`
      }
      stackEls.forEach((el, i) => {
        el.style.left = `${home.x - R * (phone ? 1.75 : 0.95) + i * 7}px`
        el.style.top = `${home.y + R * (phone ? 1.08 : 0.78) - i * 9}px`
      })
    }

    // the clock runs only while the plate is on screen
    let clock = 0
    let last = 0
    let visible = false
    const tick = () => {
      const now = performance.now()
      // and not before its brief has landed (note-to-brief.tsx holds data-wait on the plate until then)
      const waiting = plate?.hasAttribute('data-wait')
      if (visible && !reduced && !waiting && last) clock += Math.min(0.05, (now - last) / 1000)
      last = now
    }
    const where = (i: number) => {
      const t = clock % ROUND
      const b = TRIPS[i]
      const go = glide(span(t, b.out, b.there))
      const come = glide(span(t, b.home, b.back))
      return { t, go, come, k: go * (1 - come) }
    }
    const targets = (): Pt[] =>
      [
        home,
        ...TRIPS.map((_, i) => {
          if (reduced) return home
          const job = jobs[i] ?? home
          const { k } = where(i)
          return { x: lerp(home.x, job.x, k), y: lerp(home.y, job.y, k) }
        }),
      ] as Pt[]

    // the slips ride with their drops: out with the brief, back with the file; returned files stack up
    const place = () => {
      tick()
      const returned = reduced ? 1 : Math.floor(clock / ROUND) * TRIPS.length
      let landed = returned
      TRIPS.forEach((b, i) => {
        const { t, go, come, k } = where(i)
        const job = jobs[i] ?? home
        const x = lerp(home.x, job.x, k)
        const y = lerp(home.y, job.y, k)
        const cap = capEls[i]
        const working = span(t, b.there - 0.2, b.there + 0.2) * (1 - span(t, b.home - 0.2, b.home))
        cap?.style.setProperty('--on', reduced ? '1' : working.toFixed(3))
        const slip = carried[i]
        if (slip) {
          const away = !reduced && go > 0.02 && come < 0.98
          const returning = t >= b.home
          slip.dataset.kind = returning ? 'back' : 'out'
          slip.style.opacity = away ? String(Math.min(1, go * 3, (1 - come) * 3)) : '0'
          slip.style.transform = `translate(${x + radii[i] * 0.4}px, ${y - radii[i] * 1.9}px) rotate(${returning ? 4 : -4}deg)`
        }
        if (!reduced && t >= b.back) landed += 1
      })
      const shown = Math.min(STACK, landed)
      stackEls.forEach((el, i) => el.toggleAttribute('data-on', i < shown))
    }

    let liquid: DropsStage | null = null
    const canDrops = supportsDrops()
    const free = () => {
      liquid?.stop()
      liquid = null
      holder.replaceChildren()
      stage.removeAttribute('data-liquid')
    }
    const start = () => {
      free()
      if (!canDrops) return
      // a fresh canvas each time: a stopped stage has given up its WebGL context for good
      const canvas = document.createElement('canvas')
      canvas.className = 'ag-r4__canvas'
      canvas.setAttribute('aria-hidden', 'true')
      holder.replaceChildren(canvas)
      stage.setAttribute('data-liquid', '')
      liquid = startDropsStage({
        canvas,
        groups: [R, ...radii],
        start: home,
        paper: true,
        frame: () => {
          place()
          return { targets: targets(), rects: [] }
        },
        onFail: free,
      })
    }
    // the liquid runs near the screen; the clock only while at least a third of the plate shows
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !liquid) start()
        else if (!entry.isIntersecting && liquid) free()
      },
      { rootMargin: '50% 0px' }
    )
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { threshold: 0.35 }
    )
    near.observe(stage)
    seen.observe(stage)

    let restart = 0
    const resized = () => {
      measure()
      clearTimeout(restart)
      restart = window.setTimeout(() => liquid && start(), 200)
    }
    void document.fonts.ready.then(measure)
    measure()
    place()
    const unResize = onResize(resized)
    return () => {
      near.disconnect()
      seen.disconnect()
      free()
      clearTimeout(restart)
      unResize()
    }
  }, [])

  return (
    <div ref={stageRef} className="ag-r4__stage">
      <div ref={holderRef} className="ag-r4__liquid" aria-hidden="true" />
      <h2 className="ag-say ag-r4__say">
        {say.map((line, i) => (
          <span key={i}>{line}</span>
        ))}
      </h2>
      <p className="ag-r4__main">{main}</p>
      {caps.map((cap, i) => (
        <p key={cap} className="ag-r4__cap" data-cap={i} style={{ '--c': i } as CSSProperties}>
          {cap}
        </p>
      ))}
      {caps.map((cap, i) => (
        <p key={`carry-${cap}`} className="ag-slip ag-r4__carry" data-carry={i} aria-hidden="true">
          <span className="ag-r4__out">{out}</span>
          <span className="ag-r4__in">{file}</span>
        </p>
      ))}
      {Array.from({ length: STACK }, (_, i) => (
        <p
          key={`stack-${i}`}
          className="ag-slip ag-r4__stack"
          data-stack={i}
          aria-hidden={i > 0 || undefined}
        >
          {file}
        </p>
      ))}
      <div className="ag-slip ag-r4__brief">
        <b>{brief}</b>
        {briefLines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>
    </div>
  )
}
