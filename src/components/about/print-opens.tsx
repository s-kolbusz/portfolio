'use client'

import { useEffect, useRef } from 'react'

import { onResize, pageTimeline, pageY, readStop, riseLines, viewAnim } from './stop'

/** the part above has been told; nothing here moves for this many screens of scrolling after it */
const CALM = 0.3
/** in a held part (stop.tsx), the photo opens over this share of the stop, then the story, the
 * decision and the price follow one another */
const OPEN_IN = 0.3
/** ...and the view moves in on the print head over at least this share of it, with the second
 * paragraph */
const ZOOM_IN = 0.3

/**
 * Direction A, the printer (owner, 2026-11-30): the heading's pill is a slice of the whole printer
 * from the front, across the gantry, where the green head and mounts and the purple hinge are parts I
 * printed for it (the owner's own cut). The scroll takes the slice out of the
 * sentence (an empty capsule stays) and, in one smooth move, carries it to its own place in the
 * photo while the photo opens out of it on every side, like the fence. It does not imitate printing:
 * hard layer steps read as an old screen drawing line by line, not as a 3D print (owner, 30.11); the
 * printed parts in the photos are the proof. Then, as the paragraph about the rebuilt head rises, the
 * view moves in on the head inside the same frame and comes through as the close-up of it: one frame
 * and one camera move (owner, 30.11: a second photo flying out of the pill read as stuck on).
 * Scrolling up runs it all back into the pill.
 *
 * Like the fence (pill-opens.tsx): measured once and on every resize, then handed to the browser as
 * one animation on the page's scroll timeline; nothing is computed per frame. On phones (owner,
 * 2026-12-01) the photo stands right under the heading and all of it runs on the photo's own way
 * up the screen instead (stop.tsx, viewAnim). With reduced motion, or with no scroll timeline, the
 * photo simply stands whole.
 */
export function PrintOpens() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const box = ref.current?.parentElement
    const path = box?.closest<HTMLElement>('.ab-path')
    const pill = path?.querySelector<HTMLElement>('[data-ab-print]')
    const img = box?.querySelector<HTMLElement>('img[data-crop]')
    if (!box || !path || !pill || !img) return
    if (!('ScrollTimeline' in window)) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const phoneQ = matchMedia('(max-width: 700px)')

    let anims: Animation[] = []
    let dead = false

    const measure = () => {
      if (dead) return
      anims.forEach((a) => a.cancel())
      anims = []
      delete path.dataset.abPrint
      delete path.dataset.abStory
      delete path.dataset.abDone
      if (still.matches) return
      // measured as it will stand: armed, the close-up lies over the photo instead of under it in
      // the flow (on phones that changes the column's height)
      path.dataset.abPrint = ''
      const [cx, cy, cw, ch] = img.dataset.crop!.split(',').map(Number)

      const root = document.documentElement
      const vh = window.innerHeight
      const max = root.scrollHeight - vh
      const W = img.offsetWidth
      const H = img.offsetHeight
      const pw = pill.offsetWidth
      const ph = pill.offsetHeight
      if (!W || !H || !pw || !ph || max <= 0) {
        delete path.dataset.abPrint
        return
      }

      // the photo at home: its centre on the page, and its top
      const r = img.getBoundingClientRect()
      const home = { x: r.left + r.width / 2, y: pageY(img, r) + r.height / 2 }
      const p = pill.getBoundingClientRect()
      // the pill rises with its heading inside a mask (rise.tsx): take away how far it still is from
      // its place in the line
      const lifted = getComputedStyle(pill.parentElement ?? pill).transform
      const lift = lifted && lifted !== 'none' ? new DOMMatrix(lifted).m42 : 0
      // the slice leaves the heading's capsule on every width: on phones the photo stands right
      // under the heading, so the flight is on the screen there too (owner, 2026-12-01)
      const at = { x: p.left + p.width / 2, y: pageY(pill, p) + p.height / 2 - lift }
      const tilt = parseFloat(getComputedStyle(pill).rotate) || 0
      const round = Math.min(parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0, ph / 2)

      // on the pill: the slice scaled to the pill, turned with it, its centre on the pill's centre
      const kx = pw / (cw * W)
      const ky = ph / (ch * H)
      const ox = (cx + cw / 2 - 0.5) * W * kx
      const oy = (cy + ch / 2 - 0.5) * H * ky
      const t = (tilt * Math.PI) / 180
      const rx = ox * Math.cos(t) - oy * Math.sin(t)
      const ry = ox * Math.sin(t) + oy * Math.cos(t)
      const onPill = `translate(${at.x - home.x - rx}px, ${at.y - home.y - ry}px) rotate(${tilt}deg) scale(${kx}, ${ky})`
      const atHome = 'translate(0px, 0px) rotate(0deg) scale(1, 1)'
      const pct = (n: number) => `${(n * 100).toFixed(3)}%`
      const inset = (tp: number, rt: number, bt: number, lt: number, rx: number, ry: number) =>
        `inset(${pct(tp)} ${pct(rt)} ${pct(bt)} ${pct(lt)} round ${rx}px / ${ry}px)`
      // the slice alone, with the pill's round ends (in the photo's own pixels, before the scale)
      const clipPill = inset(cy, 1 - cx - cw, 1 - cy - ch, cx, round / kx, round / ky)
      const clipAll = inset(0, 0, 0, 0, 0, 0)

      const o = (s: number) => Math.min(Math.max(s / max, 0), 1)
      const ease = 'cubic-bezier(0.37, 0, 0.63, 1)'
      const view = pageTimeline
      const run = (el: Element, keys: Keyframe[]) =>
        anims.push(el.animate(keys, { fill: 'both', timeline: view() }))

      const inOrder = (keys: Keyframe[]) => {
        let last = 0
        for (const k of keys) {
          k.offset = Math.max(k.offset as number, last)
          last = k.offset
        }
        return keys
      }

      // the move in (owner, 30.11: one frame and one camera move instead of a second photo flying in):
      // inside the photo's own frame the view narrows on the print head, evenly in scale, while the
      // frame stays put; the close-up of the head, which shows that same view, lies over it at the
      // matching place and size and comes through as the view closes in, so at the end the frame
      // holds the sharp close-up. Measured as a handful of exact steps, so the view never leaves
      // the frame between them. `at` places step q (0 to 1) on the animation's own timeline.
      const close = box.querySelector<HTMLElement>('img[data-view]')
      const [vx, vy, vw] = (close?.dataset.view ?? '0,0,1,1').split(',').map(Number)
      const STEPS = 10
      const zoom = (at: (q: number) => number) => {
        const T: Keyframe[] = []
        const C: Keyframe[] = []
        const V: Keyframe[] = []
        for (let i = 0; i <= STEPS; i++) {
          const u = (1 - Math.cos((Math.PI * i) / STEPS)) / 2
          const offset = at(i / STEPS)
          const w = Math.pow(vw, u)
          const ox = (vx * (1 - w)) / (1 - vw)
          const oy = (vy * (1 - w)) / (1 - vw)
          const sc = 1 / w
          const tx = -W / 2 - sc * (ox * W - W / 2)
          const ty = -H / 2 - sc * (oy * H - H / 2)
          T.push({
            offset,
            transform: `translate(${tx}px, ${ty}px) rotate(0deg) scale(${sc}, ${sc})`,
          })
          C.push({ offset, clipPath: inset(oy, 1 - ox - w, 1 - oy - w, ox, 0, 0) })
          const k = vw / w
          const cxp = ((vx - ox) / w) * W + (k * W) / 2 - W / 2
          const cyp = ((vy - oy) / w) * H + (k * H) / 2 - H / 2
          // it comes through with soft edges, so it never reads as a smaller photo pasted into the
          // frame; the soft edge grows out past the frame as the view closes in, and is gone at the end
          const seen = Math.min(Math.max((u - 0.4) / 0.45, 0), 1)
          // the soft edge stays inside it till it nearly fills the frame
          const edge = 100 + 300 * Math.min(Math.max((k - 0.82) / 0.18, 0), 1)
          V.push({
            offset,
            transform: `translate(${cxp}px, ${cyp}px) scale(${k})`,
            opacity: seen,
            maskSize: `${edge}% ${edge}%`,
          })
        }
        return { T, C, V }
      }
      // the photo and the close-up: out of the pill, home and open, then the move in
      const play = (
        add: (el: Element, keys: Keyframe[]) => void,
        s0: number,
        homeBy: number,
        openFrom: number,
        s1: number,
        z: ReturnType<typeof zoom>
      ) => {
        add(
          img,
          inOrder([
            { offset: 0, transform: onPill, opacity: 0 },
            {
              offset: Math.max(s0 - 0.0001, 0),
              transform: onPill,
              opacity: 0,
              easing: 'steps(1, end)',
            },
            { offset: s0, transform: onPill, opacity: 1, easing: ease },
            { offset: homeBy, transform: atHome, opacity: 1 },
            ...(close ? z.T.map((k) => ({ ...k, opacity: 1 })) : []),
            { offset: 1, transform: close ? z.T[STEPS].transform : atHome, opacity: 1 },
          ])
        )
        add(
          img,
          inOrder([
            { offset: 0, clipPath: clipPill },
            { offset: openFrom, clipPath: clipPill, easing: ease },
            { offset: s1, clipPath: clipAll },
            ...(close ? z.C : []),
            { offset: 1, clipPath: close ? z.C[STEPS].clipPath : clipAll },
          ])
        )
        if (close)
          add(
            close,
            inOrder([
              { offset: 0, transform: z.V[0].transform, opacity: 0, maskSize: '100% 100%' },
              ...z.V,
              { offset: 1, transform: z.V[STEPS].transform, opacity: 1 },
            ])
          )
      }
      const photo = getComputedStyle(pill).backgroundImage

      // phones (no stop): the photo stands right under its heading (owner, 2026-12-01). On its own
      // way up the screen it leaves the heading's capsule and opens, then the view moves in on the
      // head; the story, the decision and the price rise in CSS on their own views (about.css)
      const stop = readStop(path)
      if (!stop) {
        // as shares of this stretch of the photo's way: from its top a third up the screen till it
        // has passed the middle
        const FROM = 'cover 18%'
        const TO = 'cover 66%'
        const opened = 0.55
        const add = (el: Element, keys: Keyframe[]) => anims.push(viewAnim(el, keys, img, FROM, TO))
        add(pill, [
          { offset: 0, backgroundImage: photo, easing: 'steps(1, start)' },
          { offset: 1, backgroundImage: 'none' },
        ])
        play(
          add,
          0,
          opened * 0.55,
          opened * 0.2,
          opened,
          zoom((q) => opened + (1 - opened) * q)
        )
        path.dataset.abStory = ''
        path.dataset.abPhone = ''
        return
      }

      // 1. the heading, once the part above has been told and a calm stretch has passed (owner,
      // 30.11: one thing at a time, with calm between the parts)
      const heading = path.querySelector<HTMLElement>('h2')
      const prev = path.previousElementSibling as HTMLElement | null
      const prevDone = Number(prev?.dataset.abDone)
      const calm = Number.isFinite(prevDone) ? prevDone + CALM * vh : 0
      const stands = heading
        ? riseLines(heading, run, o, {
            gate: calm,
            step: 0.04 * vh,
            dur: 0.14 * vh,
            own: 0.24 * vh,
          })
        : calm
      // 2. the photo out of the pill, once the heading stands, over the stop's first steps
      const s0 = Math.max(stands + 0.04 * vh, stop.start)
      const s1 = s0 + OPEN_IN * stop.len
      // the story is the paragraphs under the heading, not the heading again
      const text = [...path.querySelectorAll<HTMLElement>('.ab-prn__text .ab-tx')]

      // the capsule keeps its picture till the slice takes it, in the same frame
      run(pill, [
        { offset: 0, backgroundImage: photo },
        { offset: o(s0 - 1), backgroundImage: photo, easing: 'steps(1, end)' },
        { offset: o(s0), backgroundImage: 'none' },
        { offset: 1, backgroundImage: 'none' },
      ])
      // 3. the story, and the camera moving in on the head as the second paragraph (the rebuilt head)
      // rises, after the photo is open
      let z0 = s1
      let z1 = s1
      if (text.length) {
        const [first, ...rest] = text
        const line = { held: true, step: 0.035 * vh, dur: 0.12 * vh, own: 0.32 * vh }
        z0 = riseLines([first], run, o, { ...line, gate: s1 })
        const e2 = rest.length ? riseLines(rest, run, o, { ...line, gate: z0 }) : z0
        z1 = Math.max(z0 + ZOOM_IN * stop.len, e2)
      }
      const told = z1

      // the move home leads and the opening follows, overlapping, so the photo opens mostly once it
      // is out of the heading and does not cover the sentence's words (one move, never a stop)
      play(
        run,
        o(s0),
        o(s0 + (s1 - s0) * 0.55),
        o(s0 + (s1 - s0) * 0.2),
        o(s1),
        zoom((q) => o(z0 + (z1 - z0) * q))
      )

      const inEase =
        getComputedStyle(document.documentElement).getPropertyValue('--sp-in').trim() || ease
      const piece = (els: Element[], box: Element | null, after: number) => {
        if (!box || !els.length) return after
        const self = pageY(box) - 0.88 * vh
        const a = Math.max(self, after + 0.03 * vh)
        const b = a + (self >= after ? 0.3 : 0.16) * vh
        // the whole piece starts under its box's edge: the price sentence and its hint share one
        // box, so a share of the sentence's own height left its first line peeking out
        const under = `translateY(${Math.ceil((box as HTMLElement).offsetHeight * 1.1 + 8)}px)`
        for (const el of els)
          run(el, [
            { offset: 0, transform: under },
            { offset: o(a), transform: under, easing: inEase },
            { offset: o(b), transform: 'translateY(0px)' },
            { offset: 1, transform: 'translateY(0px)' },
          ])
        return b
      }
      const dec = path.querySelector('.ab-dec')
      const decided = piece(dec ? [...dec.querySelectorAll('.ab-dec__in')] : [], dec, told)
      const calc = path.querySelector('.ab-calc')
      const priced = piece(calc ? [...calc.children] : [], calc, decided)
      path.dataset.abPrint = ''
      path.dataset.abStory = ''
      // the next part waits for this one to be told
      path.dataset.abDone = String(Math.round(priced))
      path.dispatchEvent(new Event('ab-done'))
    }

    measure()
    // the pill moves when its heading rewraps, the photo when the layout around it changes
    let raf = 0
    const again = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    // a held part is measured first (stop.tsx), and the part above says when it has been told
    path.addEventListener('ab-stop', again)
    const above = path.previousElementSibling
    above?.addEventListener('ab-done', again)
    const ro = new ResizeObserver(again)
    ro.observe(path)
    ro.observe(document.body)
    ro.observe(pill.closest('h2') ?? pill)
    document.fonts?.ready.then(again)
    // the screen's height alone (a phone's toolbar) does not move anything
    const unResize = onResize(again)
    still.addEventListener('change', again)
    phoneQ.addEventListener('change', again)
    // the first screen's entry moves things with transforms, which no observer sees
    const late = window.setTimeout(again, 2600)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(late)
      unResize()
      still.removeEventListener('change', again)
      phoneQ.removeEventListener('change', again)
      path.removeEventListener('ab-stop', again)
      above?.removeEventListener('ab-done', again)
      ro.disconnect()
      anims.forEach((a) => a.cancel())
      delete path.dataset.abPrint
      delete path.dataset.abStory
      delete path.dataset.abDone
    }
  }, [])

  return <span ref={ref} hidden />
}
