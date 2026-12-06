'use client'

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'

import { Link, useRouter } from '@/i18n/navigation'
import { useScrollStore } from '@/lib/stores'

export interface DoorTarget {
  href: string
  title: string
  /** the quiet end of the title, in the lighter ink (" z agentami") */
  tail?: string
  line: string
  /** a page not built yet shows its door, but the door does not open */
  built: boolean
}

/**
 * A trackpad keeps sending wheel events for a second after the reader lets go, so the pull that opened
 * the door would scroll the next page down as it arrives (owner's recording, 2026-11-29: the page
 * jumped up and down). Wheel input is swallowed from going through until the next page has settled.
 */
let swallowUntil = 0
const swallow = (event: WheelEvent) => {
  if (performance.now() < swallowUntil) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
}
const holdWheel = (ms: number) => {
  swallowUntil = performance.now() + ms
  window.removeEventListener('wheel', swallow, { capture: true })
  window.addEventListener('wheel', swallow, { capture: true, passive: false })
}

/**
 * One way through at a time, and never a second one by itself (owner, 2026-11-29: Back sometimes
 * added an entry, sometimes acted like a replace).
 * Back restores the scroll on the stretched band, and anything that read that as a pull sent the
 * reader on again. Two earlier guards still let it through: "any input counts as a pull" (a trackpad
 * back swipe is a wheel, a mouse back button a pointerdown), and "armed once the band was seen at
 * rest 1.2 s after Back" (in dev the page can render at the top first, past 1.2 s, and the restored
 * scroll lands on the band after that: a race with render time, hence "sometimes").
 * Now the band is armed only by the reader's own downward scroll that starts while the band is not yet
 * past the threshold, in the current history epoch, on a door that is on screen. A restored scroll is
 * not an input, so it can never arm the door; it just springs back. Every Back/Forward moves the epoch
 * on and drops a push still pending.
 */
let historyEpoch = 0
let pendingPush = 0
if (typeof window !== 'undefined') {
  const moved = () => {
    historyEpoch += 1
    window.clearTimeout(pendingPush)
    pendingPush = 0
    document.querySelectorAll('.sp-door__veil').forEach((veil) => veil.remove())
  }
  window.addEventListener('popstate', moved)
  window.addEventListener('pageshow', (event) => event.persisted && moved())
}

/** how far past the end the band stretches before it gives way, in screen heights */
const RUN = 0.6
/** a pull released past this share goes through; anything less springs back */
const GIVE = 0.82

/**
 * The door at the end of every subpage (owner's idea, 2026-11-26): scrolling past the contact stretches a
 * band that shows the next page's title. Let go early and the band springs back; pull it all the way and
 * you are on the next page. The band is a runway under a sticky door: the space between its top edge and
 * the door's content is the stretch. The title is also a plain link (keyboard, reduced motion).
 */
export function Door({ next, peek }: { next: DoorTarget; peek: ReactNode }) {
  const t = useTranslations('subpage')
  const router = useRouter()
  const lenis = useScrollStore((state) => state.lenis)
  const runRef = useRef<HTMLElement>(null)
  /** pulled past half: the tail darkens and an unbuilt page says it is coming (the only thing the
   * pull still sets through React; everything that moves runs on the page's scroll timeline) */
  const [past, setPast] = useState(false)
  /** the history epoch in which this door was gone through; Back starts a new one */
  const left = useRef(-1)

  useEffect(() => {
    const run = runRef.current
    if (!run) return
    // the same Door instance is reused on the next page: it starts closed there
    left.current = -1
    // with reduced motion the door is a plain section (subpage.css): no stretch, no spring
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let raf = 0
    let idle = 0
    const bounds = () => {
      const vh = window.innerHeight
      const door = run.querySelector<HTMLElement>('.sp-door')?.offsetHeight ?? vh * 0.6
      const top = run.getBoundingClientRect().top + window.scrollY
      const start = top + door - vh
      return { start, length: RUN * vh }
    }
    const to = (y: number, duration: number) => {
      if (lenis) lenis.scrollTo(y, { duration, force: true })
      else window.scrollTo({ top: y, behavior: 'smooth' })
    }
    // going through (owner, 2026-11-29): the glimpse of the next page grows into it. A veil in the
    // card's ground opens from the card to the full screen, carrying the card's question where it
    // stood; the next page then takes that question over as its title (see the arrival below), so
    // the words never vanish and rise again. No view transition: it froze the page and hid the
    // scrollbar while the next route rendered, and left the history unreliable.
    let veil: HTMLDivElement | null = null
    const goThrough = () => {
      holdWheel(3000)
      const peek = run.querySelector<HTMLElement>('.sp-door__peek')
      const card = peek?.firstElementChild as HTMLElement | null | undefined
      const question = peek?.querySelector<HTMLElement>('[class*="peek__q"]')
      const r = peek?.getBoundingClientRect()
      // no lenis.stop(): it sets overflow hidden, so the scrollbar vanished and the page jumped
      veil = document.createElement('div')
      veil.className = 'sp-door__veil'
      veil.setAttribute('aria-hidden', 'true')
      veil.style.background = card
        ? getComputedStyle(card).backgroundColor
        : getComputedStyle(document.body).backgroundColor
      const vw = window.innerWidth
      const vh = window.innerHeight
      veil.style.clipPath = r
        ? `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px)`
        : 'inset(100% 0 0 0)'
      if (question) {
        const q = question.getBoundingClientRect()
        const words = question.cloneNode(true) as HTMLElement
        const cs = getComputedStyle(question)
        words.className = 'sp-door__words'
        Object.assign(words.style, {
          left: `${q.left}px`,
          top: `${q.top}px`,
          width: `${q.width}px`,
          font: cs.font,
          letterSpacing: cs.letterSpacing,
          color: cs.color,
        })
        veil.appendChild(words)
        // where each word of the question stands, for a next page whose title flows inline with
        // more text and so can only be flown word by word (About: "Nie wierzę na słowo. Zakopane…")
        const at: { left: number; top: number }[] = []
        const walk = document.createTreeWalker(question, NodeFilter.SHOW_TEXT)
        for (let node = walk.nextNode(); node; node = walk.nextNode()) {
          const text = node.textContent ?? ''
          for (const m of text.matchAll(/\S+/g)) {
            const range = document.createRange()
            range.setStart(node, m.index)
            range.setEnd(node, m.index + m[0].length)
            const w = range.getBoundingClientRect()
            at.push({ left: w.left, top: w.top })
          }
        }
        sessionStorage.setItem(
          'door-title',
          JSON.stringify({
            // next.href is the unprefixed path ('/agents'); the address gains /<locale> in front
            path: next.href,
            at: Date.now(),
            left: q.left,
            top: q.top,
            size: parseFloat(cs.fontSize),
            words: at,
          })
        )
        // the next page's opening words must not rise again: the title arrives already set
        document.documentElement.dataset.doorIn = String(Date.now())
      }
      // a card with a frame (one on paper, against paper) keeps it while it grows: the frame opens
      // with the veil to the screen's edges instead of vanishing as the veil covers the card
      const edge = card ? getComputedStyle(card) : null
      let frame: HTMLDivElement | null = null
      if (r && edge && parseFloat(edge.borderTopWidth) > 0) {
        frame = document.createElement('div')
        frame.className = 'sp-door__frame'
        Object.assign(frame.style, {
          border: `${edge.borderTopWidth} solid ${edge.borderTopColor}`,
          left: `${r.left}px`,
          top: `${r.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
        })
        veil.appendChild(frame)
      }
      document.body.appendChild(veil)
      // if the next page never comes, the veil does not stay over this one
      const lost = veil
      window.setTimeout(() => lost.remove(), 6000)
      // settle its starting place (a forced style read), then open: no animation frames needed
      void veil.getBoundingClientRect()
      veil.style.clipPath = 'inset(0px 0px 0px 0px)'
      if (frame)
        Object.assign(frame.style, { left: '0px', top: '0px', width: `${vw}px`, height: `${vh}px` })
      window.clearTimeout(pendingPush)
      pendingPush = window.setTimeout(() => {
        pendingPush = 0
        router.push(next.href)
      }, 560)
    }
    // armed: the reader scrolled down themselves while the band was short of the threshold (above)
    let armedIn = -1
    const armed = () => armedIn === historyEpoch
    // a door Next keeps mounted on a hidden page has no box: it measures nothing and arms nothing
    const shown = () => run.getClientRects().length > 0
    const settle = () => {
      if (!shown()) return
      const { start, length } = bounds()
      const p = (window.scrollY - start) / length
      if (p <= 0.01 || left.current === historyEpoch) return
      if (next.built && p >= GIVE && armed() && !pendingPush) {
        left.current = historyEpoch
        goThrough()
        return
      }
      if (p < 1.01 || !armed()) to(start, 0.9) // the band springs back to the door at rest
    }
    // what the pull moves, played by the browser on the page's scroll (owner, 2026-12-01: driven
    // from React on every frame, the band stuttered on the iPhone, where the scroll runs apart from
    // the page's scripts). Without a scroll timeline the frame sets --pull instead.
    const timeline =
      'ScrollTimeline' in window
        ? new ScrollTimeline({ source: document.documentElement, axis: 'block' })
        : undefined
    let moves: Animation[] = []
    const play = () => {
      moves.forEach((a) => a.cancel())
      moves = []
      if (!timeline || !shown()) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (max <= 0) return
      const { start, length } = bounds()
      const a = Math.min(Math.max(start / max, 0), 1)
      const b = Math.min(Math.max((start + length) / max, a), 1)
      const phone = window.matchMedia('(max-width: 700px)').matches
      // from the door at rest (a) to the band pulled all the way (b), or `share` of that way
      const along = (el: Element | null, from: Keyframe, to: Keyframe, share = 1) => {
        if (!el) return
        moves.push(
          el.animate(
            [
              { ...from, offset: 0 },
              { ...from, offset: a },
              { ...to, offset: a + (b - a) * share },
              { ...to, offset: 1 },
            ],
            { fill: 'both', timeline }
          )
        )
      }
      along(
        run.querySelector('.sp-door__seam'),
        { transform: 'scaleX(0)' },
        { transform: 'scaleX(1)' }
      )
      along(
        run.querySelector('.sp-door__next'),
        { transform: 'scale(1)' },
        { transform: 'scale(1.25)' }
      )
      // gone by 1 / 1.6 of the pull, as before
      along(run.querySelector('.sp-door__line'), { opacity: 1 }, { opacity: 0 }, 1 / 1.6)
      along(
        run.querySelector('.sp-door__peek'),
        { transform: 'translate(0px, 0px) rotate(2.2deg)' },
        { transform: `translate(60px, ${phone ? -90 : -120}px) rotate(0deg)` }
      )
      along(
        run.querySelector('.sp-door__pull i'),
        { transform: 'scaleX(0.2833)' },
        { transform: 'scaleX(1)' }
      )
    }
    const measure = () => {
      raf = 0
      if (!shown()) return
      const { start, length } = bounds()
      const raw = (window.scrollY - start) / length
      const p = Math.min(Math.max(raw, 0), 1)
      setPast(p > 0.5)
      if (!timeline) run.style.setProperty('--pull', p.toFixed(4))
      window.clearTimeout(idle)
      idle = window.setTimeout(settle, 220)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    // the reader's own downward scroll, begun before the band is past the threshold, arms the door
    const arm = () => {
      if (!shown()) return
      const { start, length } = bounds()
      if ((window.scrollY - start) / length < GIVE) armedIn = historyEpoch
    }
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY > 0 && Math.abs(event.deltaY) > Math.abs(event.deltaX)) arm()
    }
    let touchY = 0
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? 0
    }
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY ?? touchY
      if (touchY - y > 4) arm()
    }
    const onKey = (event: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key)) arm()
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('keydown', onKey)
    // the page's length changes as its pictures load and its parts measure themselves
    const replay = () => {
      cancelAnimationFrame(again)
      again = requestAnimationFrame(play)
    }
    let again = 0
    const ro = new ResizeObserver(replay)
    ro.observe(document.body)
    window.addEventListener('resize', replay)
    play()
    measure()
    if (next.built) router.prefetch(next.href)
    return () => {
      if (veil) {
        // the next page is coming: the smooth scroll starts again from its top. The veil stays until
        // the next page has its first screen in place (DoorArrival takes it away), or a white frame
        // shows between the two pages
        lenis?.scrollTo(0, { immediate: true, force: true })
      }
      cancelAnimationFrame(raf)
      cancelAnimationFrame(again)
      ro.disconnect()
      window.removeEventListener('resize', replay)
      moves.forEach((a) => a.cancel())
      window.clearTimeout(idle)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', schedule)
    }
  }, [lenis, next.built, next.href, router])

  const title = (
    <>
      {next.title}
      {next.tail && <span className="sp-door__tail">{next.tail}</span>}
    </>
  )

  return (
    <section ref={runRef} className="sp-door-run" style={{ '--run': RUN } as CSSProperties}>
      <span className="sp-door__seam" aria-hidden="true" />
      <div className="sp-door" data-pulled={past || undefined}>
        <p className="sp-label">{t('next')}</p>
        {next.built ? (
          <Link href={next.href} className="sp-door__next">
            {title}
          </Link>
        ) : (
          <p className="sp-door__next">{title}</p>
        )}
        <p className="sp-door__line">{next.line}</p>
        <div className="sp-door__peek" aria-hidden="true">
          {peek}
        </div>
        <p className="sp-door__pull" aria-hidden="true">
          <span>{next.built || !past ? t('pull') : t('soon')}</span>
          <b>
            <i />
          </b>
        </p>
      </div>
    </section>
  )
}

/** Samples a standard cubic-bezier easing curve so multi-frame keyframes keep continuous velocity. */
function bezierEase(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const sample = (a: number, b: number, u: number) =>
    3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u
  return (t: number) => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    let lo = 0
    let hi = 1
    for (let k = 0; k < 12; k++) {
      const mid = (lo + hi) * 0.5
      if (sample(x1, x2, mid) < t) lo = mid
      else hi = mid
    }
    return sample(y1, y2, (lo + hi) * 0.5)
  }
}

/** Assigns reading-order line indices from element top offsets within a vertical tolerance. */
function lineIndices(tops: number[], tolerance: number): number[] {
  let row = 0
  let rowTop = tops[0] ?? 0
  return tops.map((top, idx) => {
    if (idx > 0 && top - rowTop > tolerance) {
      row += 1
      rowTop = top
    }
    return row
  })
}

const ARRIVAL_EASE = bezierEase(0.36, 0.04, 0.18, 1)
const ARRIVAL_FRAMES = 24

/**
 * The other half of going through a door: the page that was walked into takes the card's question
 * over as its own title. It starts where the question stood, at the card's size, and settles into
 * place, so the words travel instead of vanishing and rising again (owner, 2026-11-29).
 */
export function DoorArrival() {
  // the same instance stays mounted from page to page (the frame is shared), so it runs per path
  const path = usePathname()
  useLayoutEffect(() => {
    // the veil from the page left behind comes off now that this page is in place
    document.querySelectorAll('.sp-door__veil').forEach((veil) => veil.remove())
    const raw = sessionStorage.getItem('door-title')
    if (!raw) {
      delete document.documentElement.dataset.doorIn
      return
    }
    sessionStorage.removeItem('door-title')
    let from: {
      path: string
      at: number
      left: number
      top: number
      size: number
      words?: { left: number; top: number }[]
    }
    try {
      from = JSON.parse(raw)
    } catch {
      delete document.documentElement.dataset.doorIn
      return
    }
    if (!location.pathname.endsWith(from.path) || Date.now() - from.at > 5000) {
      delete document.documentElement.dataset.doorIn
      return
    }
    // the shared opening's title, or a page's own opening title that marks itself for the door
    const title = document.querySelector<HTMLElement>('.sp-open h1, h1[data-door-title]')
    // the title's words are already set: mark it before anything reads its style, so their rise never
    // starts; the page-wide flag that covered the swap can go, as the mark lasts as long as this title
    // (dropping only the flag restarted the rise on the next scroll: owner, 2026-11-29)
    title?.setAttribute('data-arrived', '')
    delete document.documentElement.dataset.doorIn
    if (!title || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    window.scrollTo(0, 0)
    holdWheel(900)
    const scale = from.size / parseFloat(getComputedStyle(title).fontSize)
    const fly = { duration: 750, easing: 'cubic-bezier(0.6, 0, 0.15, 1)' }
    // a title that flows inline with more text has no box to move: each word flies on its own, from
    // where it stood on the card to its place in the title (owner, 2026-12-06: the words blinked)
    if (getComputedStyle(title).display === 'inline') {
      holdWheel(1200)
      const destSize = parseFloat(getComputedStyle(title).fontSize)
      const masks = [...title.children].filter((el): el is HTMLElement => el instanceof HTMLElement)
      const rects = masks.map((mask) => mask.getBoundingClientRect())
      const startRows = lineIndices(
        (from.words ?? []).map((w) => w.top),
        from.size * 0.6
      )
      const endRows = lineIndices(
        rects.map((rect) => rect.top),
        destSize * 0.6
      )
      masks.forEach((mask, i) => {
        const start = from.words?.[i]
        const m = rects[i]
        if (!start || !m) return
        const cs = getComputedStyle(mask)
        const padL = parseFloat(cs.paddingLeft)
        const padT = parseFloat(cs.paddingTop)
        mask.style.transformOrigin = `${padL}px ${padT}px`
        const dx = start.left - m.left - padL
        const dy = start.top - m.top - padT
        // Words climbing up from a lower line bow gently beneath the line ahead on one continuous
        // ease curve so no word hits the previous word's descender or brakes mid-air.
        const rowsUp = Math.max(0, (startRows[i] ?? 0) - (endRows[i] ?? 0))
        const arc = rowsUp * m.height * 0.55
        const keyframes: Keyframe[] = Array.from({ length: ARRIVAL_FRAMES + 1 }, (_, step) => {
          if (step === ARRIVAL_FRAMES) return { offset: 1, transform: 'none' }
          const t = step / ARRIVAL_FRAMES
          const p = ARRIVAL_EASE(t)
          const x = (1 - p) * dx
          const y = (1 - p) * dy + arc * 4 * p * (1 - p)
          const s = scale + (1 - scale) * p
          return {
            offset: t,
            transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`,
          }
        })
        mask.animate(keyframes, {
          duration: 980,
          delay: i * 40,
          fill: 'backwards',
          easing: 'linear',
        })
      })
      return
    }
    const r = title.getBoundingClientRect()
    title.style.transformOrigin = '0 0'
    title.animate(
      [
        { transform: `translate(${from.left - r.left}px, ${from.top - r.top}px) scale(${scale})` },
        { transform: 'none' },
      ],
      fly
    )
  }, [path])
  return null
}
