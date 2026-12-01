'use client'

import { useEffect, useRef } from 'react'

import { onResize, pageTimeline, pageY, readStop, viewAnim } from './stop'

/** the scroll positions of the flight, as shares of the screen's height */
const LAND = 0.38 // the photo's own place this far down the screen: it has landed
const SPAN = 1.15 // the flight takes this many screens of scrolling (owner, 30.11: it was too quick)
const START = 0.62 // ...or more: it leaves the pill once the pill's centre is this far up the screen
const LOW = 0.64 // ...but never before the pill is this far up: its heading has risen by then (about.css)
/** in a held part (stop.tsx) the photo is home this far into the stop; the story goes on after it */
const HOME_IN_STOP = 0.28

/**
 * Direction A, board A frames 2 to 4 (owner, 2026-11-29): the photo capsule in a heading is the proof
 * in miniature. The scroll takes the photo out of the sentence (an empty capsule stays), opens it to
 * the full width of the screen, and then brings it down into its own place in the layout, under the
 * Home Assistant screen. Scrolling up runs the same path back into the pill.
 *
 * The photo lives in its own place; this measures, once and on every resize, three states of it
 * against that place (on the pill, across the screen, home) and hands them to the browser as one
 * animation on the page's scroll timeline. Nothing is computed per frame. Where the browser has no
 * scroll timeline, or with reduced motion, nothing runs and the photo simply stands at home.
 */
export function PillOpens() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const merge = ref.current?.parentElement
    const path = merge?.closest<HTMLElement>('.ab-path')
    const pill = path?.querySelector<HTMLElement>('[data-ab-from]')
    if (!merge || !path || !pill) return
    if (!('ScrollTimeline' in window)) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')

    let anim: Animation | undefined
    let rest: { el: HTMLElement; anim?: Animation } | undefined
    let emptied: Animation | undefined
    let dead = false

    const measure = () => {
      if (dead) return
      anim?.cancel()
      anim = undefined
      rest?.anim?.cancel()
      rest?.el.remove()
      rest = undefined
      emptied?.cancel()
      emptied = undefined
      delete path.dataset.abArmed
      delete path.dataset.abFence
      // tell the screen at once: if the fence does not fly now, neither does the screen
      path.dispatchEvent(new Event('ab-fence'))
      if (still.matches) return
      const heading = pill.closest('h2')
      if (!heading) return
      // one photo per width: the strip of the fence, or the whole house on phones
      const img = [...merge.querySelectorAll<HTMLElement>('img[data-crop]')].find(
        (el) => getComputedStyle(el).display !== 'none'
      )
      if (!img) return
      const [cx, cy, cw, ch] = img.dataset.crop!.split(',').map(Number)

      const root = document.documentElement
      const vw = root.clientWidth
      const vh = window.innerHeight
      const max = root.scrollHeight - vh
      // the photo at home, untransformed: its size, and its centre on the page (a box keeps the
      // centre of what it holds, turned or not)
      const W = img.offsetWidth
      const H = img.offsetHeight
      const pw = pill.offsetWidth
      const ph = pill.offsetHeight
      if (!W || !H || !pw || !ph || max <= 0) return
      const r = img.getBoundingClientRect()
      const p = pill.getBoundingClientRect()
      // the pill rises with its heading inside a mask (rise.tsx): take away how far it still is from
      // its place in the line
      const lifted = getComputedStyle(pill.parentElement ?? pill).transform
      const lift = lifted && lifted !== 'none' ? new DOMMatrix(lifted).m42 : 0
      // page positions as the layout has them, also while the part is held (stop.tsx)
      const home = { x: r.left + r.width / 2, y: pageY(img, r) + r.height / 2 }
      const at = { x: p.left + p.width / 2, y: pageY(pill, p) + p.height / 2 - lift }
      const tilt = parseFloat(getComputedStyle(pill).rotate) || 0
      const homeTilt = parseFloat(getComputedStyle(img).rotate) || 0
      const round = Math.min(parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0, ph / 2)

      // on the pill: the crop scaled to the pill, turned with it, its centre on the pill's centre
      const kx = pw / (cw * W)
      const ky = ph / (ch * H)
      const ox = (cx + cw / 2 - 0.5) * W * kx
      const oy = (cy + ch / 2 - 0.5) * H * ky
      const t = (tilt * Math.PI) / 180
      const rx = ox * Math.cos(t) - oy * Math.sin(t)
      const ry = ox * Math.sin(t) + oy * Math.cos(t)
      const onPill = `translate(${at.x - home.x - rx}px, ${at.y - home.y - ry}px) rotate(${tilt}deg) scale(${kx}, ${ky})`
      const clipPill = `inset(${cy * 100}% ${(1 - cx - cw) * 100}% ${(1 - cy - ch) * 100}% ${
        cx * 100
      }% round ${round / kx}px / ${round / ky}px)`
      const clipAll = 'inset(0% 0% 0% 0% round 0px / 0px)'

      // phones (no stop): the house stands right under its heading. It flies out of the capsule and
      // opens on its own way up the screen, from when its top is in the lower part of the screen
      // (the heading and the capsule are on the screen above it) till it is a little above the middle;
      // nothing here depends on page positions or the screen's height (stop.tsx, viewAnim)
      if (!readStop(path)) {
        const ease = 'cubic-bezier(0.37, 0, 0.63, 1)'
        const atHome = `translate(0px, 0px) rotate(${homeTilt}deg) scale(1, 1)`
        const photo = getComputedStyle(pill).backgroundImage
        const from = 'cover 12%'
        const to = 'cover 42%'
        emptied = viewAnim(
          pill,
          [
            { offset: 0, backgroundImage: photo, easing: 'steps(1, start)' },
            { offset: 1, backgroundImage: 'none' },
          ],
          img,
          from,
          to
        )
        path.dataset.abArmed = ''
        anim = viewAnim(
          img,
          [
            {
              offset: 0,
              transform: onPill,
              clipPath: clipPill,
              opacity: 0,
              easing: 'steps(1, start)',
            },
            { offset: 0.001, transform: onPill, clipPath: clipPill, opacity: 1, easing: ease },
            { offset: 1, transform: atHome, clipPath: clipAll, opacity: 1 },
          ],
          img,
          from,
          to
        )
        path.dispatchEvent(new Event('ab-fence'))
        return
      }

      // the heading stands once its last line has risen (about.css: headings rise till cover 32%);
      // nothing leaves it before that (owner, 30.11: one thing at a time)
      const hr = heading.getBoundingClientRect()
      const lineH = parseFloat(getComputedStyle(heading).lineHeight) || hr.height / 3
      const stands = pageY(heading, hr) + hr.height - lineH - (vh - 0.32 * (vh + lineH))
      // the scroll positions: leave the pill, open across the screen, hold a moment, land home
      const stop = readStop(path)
      const land = home.y - LAND * vh
      const s0 = Math.max(
        Math.max(Math.min(at.y - START * vh, land - SPAN * vh), at.y - LOW * vh),
        stands
      )
      // keyframes must stay in order, whatever the layout. In a held part the photo opens on the way
      // in, holds across till the part stands still, and goes home in the stop's first steps.
      let s1: number, s2: number, s3: number
      if (stop) {
        s1 = Math.min(s0 + 0.35 * vh, Math.max(stop.start - 0.05 * vh, s0 + 0.2 * vh))
        s2 = Math.max(stop.start, s1 + 1)
        s3 = Math.max(stop.start + HOME_IN_STOP * stop.len, s2 + 0.2 * vh)
      } else {
        s3 = Math.max(land, s0 + 0.5 * vh)
        s1 = s0 + (s3 - s0) * 0.42
        s2 = s0 + (s3 - s0) * 0.6
      }
      // across the screen: edge to edge (on an ultrawide, a little past the content), right under
      // its heading like board A frame 3, so it scrolls on with the heading while it holds
      const k = Math.max(Math.min(vw, path.offsetWidth + 160) / W, 1)
      const head = pageY(heading, hr) + hr.height
      const gap = Math.min(vw * 0.03, 48)
      const across = `translate(${vw / 2 - home.x}px, ${head + gap + (k * H) / 2 - home.y}px) rotate(0deg) scale(${k}, ${k})`
      const atHome = `translate(0px, 0px) rotate(${homeTilt}deg) scale(1, 1)`

      const o = (s: number) => Math.min(Math.max(s / max, 0), 1)
      // a sine in and out: no sudden rush in the middle of the flight
      const ease = 'cubic-bezier(0.37, 0, 0.63, 1)'
      // the photo flies above everything. As it starts to shrink towards home (owner, 30.11), an
      // identical copy flying the same path under the screen and the drone shot takes over, and the
      // one on top fades out over it: where they cover the photo, they come through gradually, and
      // by the landing the photo lies under them, with no jump in any frame. Only where the photo
      // lies under others: on phones it stands alone and simply lands.
      const sinks = getComputedStyle(img).position === 'absolute'
      // the pill keeps its own photo while it rises with its heading; at the start of the flight the
      // photo here takes its place in the same frame and the pill is left an empty capsule
      const path4 = (a: number, b: number, c: number): Keyframe[] => [
        { offset: 0, transform: onPill, clipPath: clipPill, opacity: 0 },
        { offset: o(s0 - 1), transform: onPill, clipPath: clipPill, opacity: 0 },
        { offset: o(s0), transform: onPill, clipPath: clipPill, opacity: a, easing: ease },
        { offset: o(s1), transform: across, clipPath: clipAll, opacity: a },
        { offset: o(s2), transform: across, clipPath: clipAll, opacity: b, easing: ease },
        { offset: o(s3), transform: atHome, clipPath: clipAll, opacity: c },
        { offset: 1, transform: atHome, clipPath: clipAll, opacity: c },
      ]
      const keys = sinks ? path4(1, 1, 0) : path4(1, 1, 1)
      const photo = getComputedStyle(pill).backgroundImage
      const view = pageTimeline
      emptied = pill.animate(
        [
          { offset: 0, backgroundImage: photo },
          { offset: o(s0 - 1), backgroundImage: photo },
          { offset: o(s0), backgroundImage: 'none' },
          { offset: 1, backgroundImage: 'none' },
        ],
        { fill: 'both', timeline: view() }
      )
      if (sinks) {
        const el = img.cloneNode() as HTMLElement
        el.removeAttribute('data-crop')
        el.setAttribute('alt', '')
        el.setAttribute('aria-hidden', 'true')
        el.classList.add('ab-fence--rest')
        img.after(el)
        // hidden till the shrinking starts (it is then fully under the top one), then there for good
        const under = path4(0, 1, 1)
        under[3] = { ...under[3], opacity: 0 }
        under.splice(4, 0, { ...under[4], offset: o(s2 - 1), opacity: 0, easing: 'linear' })
        rest = { el }
        rest.anim = el.animate(under, { fill: 'both', timeline: view() })
      }
      path.dataset.abArmed = ''
      anim = img.animate(keys, {
        fill: 'both',
        timeline: pageTimeline(),
      })
      // the screen out of the second capsule follows the fence's way back (screen-opens.tsx)
      path.dataset.abFence = `${s2},${s3}`
      path.dispatchEvent(new Event('ab-fence'))
    }

    measure()
    // the pill moves when its heading rewraps, the photo when the layout around it changes
    let raf = 0
    const again = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    // a held part is measured first (stop.tsx) and says so
    path.addEventListener('ab-stop', again)
    const ro = new ResizeObserver(again)
    ro.observe(path)
    ro.observe(document.body)
    ro.observe(pill.closest('h2') ?? pill)
    document.fonts?.ready.then(again)
    // the viewport's height alone (a phone's toolbar) does not resize the page
    // the screen's height alone (a phone's toolbar) does not move anything
    const unResize = onResize(again)
    still.addEventListener('change', again)
    // the first screen's entry moves things with transforms, which no observer sees: measure again
    // once it has played
    const late = window.setTimeout(again, 2600)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(late)
      unResize()
      still.removeEventListener('change', again)
      path.removeEventListener('ab-stop', again)
      ro.disconnect()
      anim?.cancel()
      rest?.anim?.cancel()
      rest?.el.remove()
      emptied?.cancel()
      delete path.dataset.abArmed
      delete path.dataset.abFence
    }
  }, [])

  return <span ref={ref} hidden />
}
