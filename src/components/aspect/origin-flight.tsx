'use client'

import { useEffect, useRef } from 'react'

import { screenH } from '@/components/agents/screen'

import { HEADLINE } from './photo'

/** the hero preview's shape in the demo, 21:9 */
const HERO = 9 / 21
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'
/** how long the flight takes, once the scroll starts it */
const FLIGHT_MS = 1100

/**
 * The demo's small "Homepage hero" preview leaves the editor and grows into the Zakofy banner: the
 * same frame, with the photo and the headline band the demo shows, and on the way the real Zakofy
 * banner covers it from the bottom up, a hard edge. It ends on the banner's place and stays there;
 * the banner's own image stays hidden under it. One element, timed; the scroll starts it and sends
 * it back.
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

    let built: number[] = []
    // the window: the 21:9 part of the flyer the demo's preview shows, in the flyer's own pixels
    let W = 0
    let H = 0
    let wy = 0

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
      // the section's text waits for the landing (see aspect.css), now that there is one to wait for
      host.toggleAttribute('data-wait', true)

      // it leaves while the preview is still in sight, in the upper third of the screen: the eye
      // sees it go, and follows it down to the banner as the page comes up
      trigger = tr.top + y - vh * 0.3
      // a flight made for the old measures is let go: the next one is made from these
      if (landed) {
        flight.forEach((a) => a.cancel())
        flight = []
        land(true)
      }
      sync()
    }

    /**
     * The flight is timed, and the scroll only starts it (or sends it back): on iPad and iPhone
     * Safari a flight drawn frame by frame from the scroll trailed the page by a frame and shook
     * (owner, 2026-12-05). Both ends are on the page, so the page carries it while it flies.
     */
    let trigger = Number.POSITIVE_INFINITY
    let landed = false
    let flight: Animation[] = []
    const shown = (on: boolean) => {
      fly.style.opacity = on ? '1' : ''
      if (tileEl) tileEl.style.opacity = on ? '0' : ''
    }
    /** to the banner (or back to the preview), timed; `now` puts it there without the flight */
    const land = (there: boolean, now = false) => {
      landed = there
      const t = tileEl
      const img = shotEl
      if (!t || !img || !W) return
      if (flight.length && !now) {
        // in the air or landed: the same flight, the other way
        for (const a of flight) {
          a.playbackRate = there ? 1 : -1
          a.play()
        }
        if (there) shown(true)
        // on the way back the text goes at once; on the way in it comes when the banner is reached
        else host.removeAttribute('data-landed')
        return
      }
      const tr = t.getBoundingClientRect()
      const ir = img.getBoundingClientRect()
      const k = tr.width / W
      const start = {
        transform: `translate(${(tr.left - ir.left).toFixed(2)}px, ${(tr.top - ir.top - k * wy).toFixed(2)}px) scale(${k.toFixed(5)})`,
        clipPath: `inset(${wy.toFixed(2)}px 0px ${wy.toFixed(2)}px 0px)`,
      }
      const timing: KeyframeAnimationOptions = { duration: FLIGHT_MS, fill: 'both' }
      flight = [
        fly.animate(
          [
            { ...start, easing: EASE },
            { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px)' },
          ],
          timing
        ),
        // the real banner rises over the photo from the bottom edge, in the second half of the way
        real.animate(
          [
            { offset: 0, clipPath: 'inset(100% 0% 0% 0%)' },
            { offset: 0.35, clipPath: 'inset(100% 0% 0% 0%)', easing: EASE },
            { offset: 0.9, clipPath: 'inset(0% 0% 0% 0%)' },
            { offset: 1, clipPath: 'inset(0% 0% 0% 0%)' },
          ],
          timing
        ),
      ]
      const back = flight[0]
      back.onfinish = () => {
        // home again: the preview shows in the editor, the flyer goes, in one frame
        if (back.playbackRate < 0) shown(false)
        else host.toggleAttribute('data-landed', true)
      }
      shown(true)
      if (now) {
        flight.forEach((a) => a.finish())
        // marked at once, not on the finish event a frame later: the text would blink out
        host.toggleAttribute('data-landed', true)
      }
    }

    let raf = 0
    const sync = () => {
      raf = 0
      dress()
      const y = window.scrollY
      if (!landed && y > trigger) land(true, !flight.length && y > trigger + screenH())
      else if (landed && y < trigger - 60) land(false)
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
      flight.forEach((a) => a.cancel())
      shown(false)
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
