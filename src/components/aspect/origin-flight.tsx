'use client'

import { useEffect, useRef } from 'react'

import { screenH } from '@/components/agents/screen'

import { HEADLINE } from './photo'

type Ranged = Animation & { range?: [number, number] }

/** the hero preview's shape in the demo, 21:9 */
const HERO = 9 / 21
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'
const FLIGHT_SAMPLES = 40
const ease = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * The demo's small "Homepage hero" preview leaves the editor and grows into the Zakofy banner: the
 * same frame, with the photo and the headline band the demo shows, and on the way the real Zakofy
 * banner covers it from the bottom up, a hard edge. It ends on the banner's place and stays there;
 * the banner's own image stays hidden under it. One element, scrubbed by the scroll both ways.
 */
export function OriginFlight({ tile, shot }: { tile: string; shot: string }) {
  const flyRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<HTMLDivElement>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const realRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fly = flyRef.current
    const photo = photoRef.current
    const band = bandRef.current
    const real = realRef.current
    const host = fly?.parentElement
    if (!fly || !photo || !band || !real || !host) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const scrollTimeline = typeof ScrollTimeline !== 'undefined'

    let anims: Ranged[] = []
    /** the scroll at which the flyer is down on the banner: the section's text waits for it */
    let landAt = Number.POSITIVE_INFINITY
    const retired: Ranged[] = []
    let built: number[] = []
    // the window: the 21:9 part of the flyer the demo's preview shows, in the flyer's own pixels
    let W = 0
    let H = 0
    let wy = 0

    const play = (el: Element, k: Keyframe[], from: number, to: number, own = true): Ranged => {
      // a constant z-index keeps WebKit from moving it on the compositor, out of step with its clip
      if (own) k = k.map((f) => ({ ...f, zIndex: 1 }))
      to = Math.max(from + 0.1, to)
      // the demo's own elements are driven by hand: Chrome left a scroll timeline on the preview
      // finished and frozen at one value, whatever the scroll (seen 2026-12-05)
      if (scrollTimeline && own) {
        return el.animate(k, {
          fill: 'both',
          easing: 'linear',
          timeline: new ScrollTimeline({ source: document.documentElement, axis: 'block' }),
          rangeStart: `${from.toFixed(1)}px`,
          rangeEnd: `${to.toFixed(1)}px`,
        } as KeyframeAnimationOptions)
      }
      const a: Ranged = el.animate(k, { duration: 1000, fill: 'both', easing: 'linear' })
      a.pause()
      a.range = [from, to]
      return a
    }

    /** the photo as the demo's preview crops it (cover, at its focal point), laid over the window */
    let look = ''
    let token = 0
    let tileEl: HTMLElement | null = null
    let shotEl: HTMLImageElement | null = null
    const dress = () => {
      const t = tileEl
      const img = shotEl
      if (!t || !img || !W) return
      const bg = t.style.backgroundImage
      const pos = t.style.backgroundPosition
      const src = img.currentSrc || img.src
      const now = `${bg}|${pos}|${W}|${src}`
      if (now === look) return
      look = now
      const mine = ++token
      // the banner's own image is hidden only once its copy on the flyer has loaded
      const banner = new Image()
      banner.onload = () => {
        if (mine !== token) return
        real.style.backgroundImage = `url("${src}")`
        host.toggleAttribute('data-fly', true)
      }
      banner.src = src
      const url = /url\("?(.*?)"?\)/.exec(bg)?.[1]
      if (!url) return
      const [fx, fy] = pos.split(' ').map((v) => (parseFloat(v) || 50) / 100)
      const probe = new Image()
      probe.onload = () => {
        // a later dress() has started: its photo wins
        if (mine !== token) return
        const ar = probe.naturalWidth / probe.naturalHeight || 16 / 9
        const wh = W * HERO
        const pw = Math.max(W, wh * ar)
        const ph = pw / ar
        Object.assign(photo.style, {
          backgroundImage: `url("${url}")`,
          backgroundSize: `${pw.toFixed(1)}px ${ph.toFixed(1)}px`,
          backgroundPosition: `${((W - pw) * fx).toFixed(1)}px ${((wh - ph) * fy + wy).toFixed(1)}px`,
        })
      }
      probe.src = url
    }

    const build = () => {
      const t = document.querySelector<HTMLElement>(tile)
      const img = document.querySelector<HTMLImageElement>(`${shot} img`)
      if (!t || !img || !img.offsetWidth) return
      tileEl = t
      shotEl = img
      const vh = screenH()
      const y = window.scrollY
      const tr = t.getBoundingClientRect()
      const ir = img.getBoundingClientRect()
      const hr = host.getBoundingClientRect()
      // the banner's place on the page by layout: the section stands (sticky) later on, and a rect
      // or an offset read then would put the landing where the section stands, not where the page
      // has it; so it is let go for the reading
      const stuck = host.style.top
      host.style.top = ''
      let hostTop = 0
      for (let e: HTMLElement | null = host; e; e = e.offsetParent as HTMLElement | null)
        hostTop += e.offsetTop
      host.style.top = stuck
      const shotTop = hostTop + (ir.top - hr.top)
      const key = [vh, tr.left, tr.top + y, tr.width, ir.left, shotTop, ir.width, ir.height]
      if (key.length === built.length && key.every((v, i) => Math.abs(v - built[i]) <= 1.5)) return
      built = key

      // the flyer is the banner's box, in the section; its start puts its window on the preview
      W = ir.width
      H = ir.height
      wy = Math.max(0, (H - W * HERO) / 2)
      Object.assign(fly.style, {
        left: `${ir.left - hr.left}px`,
        top: `${ir.top - hr.top}px`,
        width: `${W}px`,
        height: `${H}px`,
      })
      Object.assign(band.style, {
        top: `${wy + W * HERO * (1 - HEADLINE.max)}px`,
        height: `${W * HERO * HEADLINE.max}px`,
      })
      band.style.setProperty('--apx-solid', `${(HEADLINE.min / HEADLINE.max) * 100}%`)
      look = ''
      dress()

      // it leaves while the preview is in the upper part of the screen, and lands with the banner
      // in the middle of it
      const from = tr.top + y - vh * 0.4
      const to = Math.max(from + vh * 0.6, shotTop - (vh - H) / 2)
      const on = Math.min(1, 1 / (to - from))
      landAt = to
      host.toggleAttribute('data-wait', true)

      // the path is planned on the screen, from the preview's place to the banner's: sampled, each
      // sample turned back into the flyer's own terms at the scroll it stands for
      const sx0 = tr.left
      const sy0 = tr.top + y - from
      const sx1 = ir.left
      const sy1 = shotTop - to
      const moves: Keyframe[] = []
      for (let i = 0; i <= FLIGHT_SAMPLES; i++) {
        const u = i / FLIGHT_SAMPLES
        const e = ease(u)
        const s = from + u * (to - from)
        const w = lerp(tr.width, W, e)
        const k = w / W
        const inset = lerp(wy, 0, e)
        // where the window's top-left corner stands on the screen, and so the flyer's translate
        const vx = lerp(sx0, sx1, e)
        const vy = lerp(sy0, sy1, e)
        const tx = vx - ir.left
        const ty = vy - (shotTop - s) - k * inset
        moves.push({
          offset: on + u * (1 - on),
          transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(5)})`,
          clipPath: `inset(${inset.toFixed(2)}px 0px ${inset.toFixed(2)}px 0px)`,
        })
      }
      // before it leaves it stands on the preview, scrolling with it
      moves.unshift({ ...moves[0], offset: 0 })

      const old = anims
      anims = [
        play(fly, moves, from, to),
        // the real banner rises over the photo from the bottom edge, in the second half of the way
        play(
          real,
          [
            { offset: 0, clipPath: 'inset(100% 0% 0% 0%)' },
            { offset: 0.35, clipPath: 'inset(100% 0% 0% 0%)', easing: EASE },
            { offset: 0.9, clipPath: 'inset(0% 0% 0% 0%)' },
            { offset: 1, clipPath: 'inset(0% 0% 0% 0%)' },
          ],
          from,
          to
        ),
        // the flyer takes the preview's place: both by hand, in the same frame, so there is never a
        // frame with both or with neither
        play(
          fly,
          [
            { offset: 0, opacity: 0, easing: 'step-end' },
            { offset: on, opacity: 1 },
            { offset: 1, opacity: 1 },
          ],
          from,
          to,
          false
        ),
        play(
          t,
          [
            { offset: 0, opacity: 1, easing: 'step-end' },
            { offset: on, opacity: 0 },
            { offset: 1, opacity: 0 },
          ],
          from,
          to,
          false
        ),
      ]
      sync()
      // the old ones come off once the new run, or at once if the new never do (a rebuild or an
      // unmount cancelled them first)
      retired.push(...old)
      const retire = () => old.forEach((a) => a.cancel())
      void Promise.all(anims.map((a) => a.ready)).then(retire, retire)
    }

    let raf = 0
    const sync = () => {
      raf = 0
      dress()
      host.toggleAttribute('data-landed', window.scrollY >= landAt - 1)
      for (const a of anims) {
        if (!a.range) continue
        const [from, to] = a.range
        a.currentTime = ((window.scrollY - from) / (to - from)) * 1000
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }

    let pending = 0
    const later = () => {
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(build)
    }
    const watch = new ResizeObserver(later)
    watch.observe(document.body)
    // the demo mounts its editor when it comes near; the preview is looked for until then
    // (and again if it mounts a new one: the old preview's animation went with it)
    let found: Element | null = null
    const seen = new MutationObserver(() => {
      const t = document.querySelector(tile)
      if (!t || t === found) return
      found = t
      built = []
      later()
    })
    seen.observe(document.body, { childList: true, subtree: true })
    later()
    window.addEventListener('load', later)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      watch.disconnect()
      seen.disconnect()
      window.removeEventListener('load', later)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      anims.forEach((a) => a.cancel())
      retired.forEach((a) => a.cancel())
      token++
      host.removeAttribute('data-fly')
      host.removeAttribute('data-wait')
      host.removeAttribute('data-landed')
    }
  }, [tile, shot])

  return (
    <div ref={flyRef} className="apx-fly" aria-hidden="true">
      <div ref={photoRef} className="apx-fly__photo" />
      <div ref={bandRef} className="apx-fly__band">
        <div className="apx-walk__band-range" />
        <div className="apx-walk__band-solid">{HEADLINE.label}</div>
      </div>
      <div ref={realRef} className="apx-fly__real" />
    </div>
  )
}
