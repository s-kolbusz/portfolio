'use client'

import { useEffect, useRef } from 'react'

import { screenH } from '@/components/agents/screen'

import { PHOTO } from './photo'

/** the three layouts the plugin's README names, and the whole photo as the editor shows it */
const SHAPES = {
  hero: { name: 'Homepage hero', w: 21, h: 9 },
  card: { name: 'Product card', w: 1, h: 1 },
  mobile: { name: 'Mobile feature', w: 9, h: 16 },
  whole: { name: PHOTO.name, w: PHOTO.w, h: PHOTO.h },
} as const
type ShapeKey = keyof typeof SHAPES

type Focal = { x: number; y: number }
const CENTRE: Focal = { x: 50, y: 50 }
const ON = PHOTO.subject

/**
 * The walk, as shares of the walk's scroll: each step holds or moves from one state to the next.
 * A state is a layout shape and a focal point; `line` is which sentence stands.
 */
const STEPS: { at: number; shape: ShapeKey; focal: Focal; line: 0 | 1 | 2 | 3 }[] = [
  { at: 0, shape: 'hero', focal: CENTRE, line: 0 },
  { at: 0.05, shape: 'hero', focal: CENTRE, line: 0 },
  { at: 0.14, shape: 'card', focal: CENTRE, line: 1 },
  { at: 0.2, shape: 'card', focal: CENTRE, line: 1 },
  { at: 0.29, shape: 'mobile', focal: CENTRE, line: 1 },
  { at: 0.34, shape: 'mobile', focal: CENTRE, line: 1 },
  { at: 0.36, shape: 'mobile', focal: CENTRE, line: 2 },
  { at: 0.47, shape: 'mobile', focal: ON, line: 2 },
  { at: 0.5, shape: 'mobile', focal: ON, line: 2 },
  { at: 0.52, shape: 'mobile', focal: ON, line: 3 },
  { at: 0.61, shape: 'card', focal: ON, line: 3 },
  { at: 0.66, shape: 'card', focal: ON, line: 3 },
  { at: 0.77, shape: 'hero', focal: ON, line: 3 },
  { at: 0.84, shape: 'hero', focal: ON, line: 3 },
  { at: 1, shape: 'whole', focal: ON, line: 3 },
]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** the frame of a shape inside a box of `bw` × `bh`: wide shapes span the width, tall ones the height */
function frameOf(shape: ShapeKey, bw: number, bh: number) {
  const s = SHAPES[shape]
  const r = s.w / s.h
  if (shape === 'hero' || shape === 'whole') {
    const w = Math.min(bw, bh * r)
    return { w, h: w / r }
  }
  const h = Math.min(bh, bw / r) * (shape === 'card' ? 0.92 : 1)
  return { w: h * r, h }
}

/** the state at `t` (0..1): frame size, focal point, the shape to name and the sentence that stands */
function stateAt(t: number, bw: number, bh: number) {
  let i = 0
  while (i < STEPS.length - 2 && t > STEPS[i + 1].at) i++
  const a = STEPS[i]
  const b = STEPS[i + 1]
  const k = ease(clamp01((t - a.at) / (b.at - a.at || 1)))
  const fa = frameOf(a.shape, bw, bh)
  const fb = frameOf(b.shape, bw, bh)
  const near = k < 0.5 ? a : b
  return {
    fw: lerp(fa.w, fb.w, k),
    fh: lerp(fa.h, fb.h, k),
    fx: lerp(a.focal.x, b.focal.x, k),
    fy: lerp(a.focal.y, b.focal.y, k),
    shape: near.shape,
    line: near.line,
  }
}

type State = ReturnType<typeof stateAt>

/**
 * Where everything stands for a state, by the rule a browser uses for `object-fit: cover` with
 * `object-position` at the focal point: the photo covers the frame, and the photo's focal point sits
 * at the same share of the frame. The frame is centred in the box.
 */
function layout(st: State, bw: number, bh: number, base: number) {
  const iw = Math.max(st.fw, st.fh * (PHOTO.w / PHOTO.h))
  const ih = iw * (PHOTO.h / PHOTO.w)
  const left = (bw - st.fw) / 2
  const top = (bh - st.fh) / 2
  const ix = left + (st.fw - iw) * (st.fx / 100)
  const iy = top + (st.fh - ih) * (st.fy / 100)
  return {
    rect: { x: left, y: top, w: st.fw, h: st.fh },
    clip: `inset(${top.toFixed(2)}px ${(bw - left - st.fw).toFixed(2)}px ${(bh - top - st.fh).toFixed(2)}px ${left.toFixed(2)}px)`,
    photo: `translate(${ix.toFixed(2)}px, ${iy.toFixed(2)}px) scale(${(iw / base).toFixed(5)})`,
    mark: `translate(${(left + (st.fx / 100) * st.fw).toFixed(2)}px, ${(top + (st.fy / 100) * st.fh).toFixed(2)}px)`,
  }
}

const SAMPLES = 220
const RISE_SAMPLES = 60

type Ranged = Animation & { range?: [number, number] }

/**
 * Scene 1 of the aspect-preview page, from the first screen to the live editor (owner, 2026-12-05).
 *
 * The first screen's photo is held where it stands while the first screen goes up, and grows into
 * the stage as the stage comes up under it.
 *
 * One photo of fixed size; the frame is a hard clip. The scroll moves the frame through the README's
 * three layouts at the centre focal point (the fisherman leaves the frame), the focal point travels
 * to him, the frame goes back through the card and the hero with him inside, and opens to the whole
 * photo, as the editor shows it.
 *
 * Then the stage stays pinned while the demo's paper slides up over it (the demo overlaps the last
 * screen of this track). The photo sits in its own layer above both, and the scroll carries it onto
 * the editor's photo: the same file at the same focal point, so when it lands and goes, nothing on
 * screen changes. Every motion is sampled at measure time and played by the browser on the scroll.
 */
export function FrameWalk({ lines, open, demo }: { lines: string[]; open: string; demo: string }) {
  const trackRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const liftRef = useRef<HTMLDivElement>(null)
  const clipRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<HTMLImageElement>(null)
  const markRef = useRef<HTMLSpanElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const ratioRef = useRef<HTMLSpanElement>(null)
  const posRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const track = trackRef.current
    const box = boxRef.current
    const lift = liftRef.current
    const clip = clipRef.current
    const photo = photoRef.current
    const mark = markRef.current
    if (!track || !box || !lift || !clip || !photo || !mark) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollTimeline = typeof ScrollTimeline !== 'undefined'
    const base = 1000

    let anims: Ranged[] = []
    let bw = 0
    let bh = 0
    let start = 0
    let walk = 1

    const pageTop = (el: HTMLElement) => {
      let y = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
        y += e.offsetTop
      return y
    }
    const progress = () => clamp01((window.scrollY - start) / walk)
    /** the editor's photo, once the demo has mounted it */
    const target = () => document.querySelector<HTMLImageElement>(`${demo} .focal-editor img`)

    let shown = -1
    const text = () => {
      const st = stateAt(still ? 1 : progress(), bw, bh)
      if (nameRef.current) nameRef.current.textContent = SHAPES[st.shape].name
      if (ratioRef.current) ratioRef.current.textContent = `${(st.fw / st.fh).toFixed(2)} : 1`
      if (posRef.current) posRef.current.textContent = `${Math.round(st.fx)}% ${Math.round(st.fy)}%`
      if (st.line !== shown) {
        shown = st.line
        track
          .querySelectorAll('.apx-walk__line')
          .forEach((el, i) => el.toggleAttribute('data-on', i === st.line))
      }
    }

    const play = (
      el: Element,
      k: Keyframe[],
      from: number,
      to: number,
      fill: FillMode = 'both'
    ): Ranged => {
      if (scrollTimeline) {
        return el.animate(k, {
          fill,
          easing: 'linear',
          timeline: new ScrollTimeline({ source: document.documentElement, axis: 'block' }),
          rangeStart: `${from.toFixed(1)}px`,
          rangeEnd: `${Math.max(from + 0.1, to).toFixed(1)}px`,
        } as KeyframeAnimationOptions)
      }
      const a: Ranged = el.animate(k, { duration: 1000, fill, easing: 'linear' })
      a.pause()
      a.range = [from, Math.max(from + 0.1, to)]
      return a
    }

    /** the lift's transform that puts the frame `r` (in the box) at `v` on the screen, origin 0 0 */
    const place = (
      v: { x: number; y: number; w: number },
      r: { x: number; y: number; w: number },
      liftX: number,
      liftY: number
    ) => {
      const k = v.w / r.w
      return `translate(${(v.x - liftX - k * r.x).toFixed(2)}px, ${(v.y - liftY - k * r.y).toFixed(2)}px) scale(${k.toFixed(5)})`
    }

    let built = ''
    const build = () => {
      const vh = screenH()
      bw = box.clientWidth
      bh = box.clientHeight
      photo.style.width = `${base}px`
      // the demo slides over the stage for one screen, and the stage stays pinned on until the
      // editor's photo stands in the middle of the screen: that is where the photo lands
      const img = target()
      const paper = document.querySelector<HTMLElement>(demo)
      const ready = !!img && img.complete && img.naturalWidth > 0
      let extra = 0
      if (ready && paper) {
        const r = img.getBoundingClientRect()
        extra = Math.max(
          0,
          Math.round(r.top - paper.getBoundingClientRect().top + r.height / 2 - vh / 2)
        )
      }
      const height = `calc(var(--apx-walk-h) + ${extra}px)`
      if (track.style.height !== height) track.style.height = height
      const margin = `calc(-100svh - ${extra}px)`
      if (paper && paper.style.marginTop !== margin) paper.style.marginTop = margin
      start = pageTop(track)
      // the track holds the walk, its last pinned screen, the demo's rise and the way to the middle
      walk = Math.max(1, track.offsetHeight - 2 * vh - extra)
      // the photo's layer stands where the stage's box is
      const boxTop = box.offsetTop
      const boxLeft = box.offsetLeft
      const first = document.querySelector<HTMLElement>(`${open} img`)
      // a rebuild swaps every animation; when nothing it is built from has moved, keep what plays.
      // The page's height changes often while scrolling (images and the demo load below), and a
      // needless swap is what showed as a blink on the iPad (owner, 2026-12-05)
      const tr = ready ? img.getBoundingClientRect() : null
      const key = [
        vh,
        bw,
        bh,
        start,
        walk,
        extra,
        boxTop,
        boxLeft,
        first?.offsetWidth,
        first ? pageTop(first) : 0,
        tr ? Math.round(tr.left) : 0,
        tr ? Math.round(tr.top + window.scrollY) : 0,
        tr ? Math.round(tr.width) : 0,
      ]
        .map((v) => Math.round(v ?? 0))
        .join(' ')
      if (key === built) return
      built = key
      // the new animations go on before the old ones come off, so no frame shows neither
      const old = anims
      anims = []
      const retire = () => old.forEach((a) => a.cancel())
      Object.assign(lift.style, {
        left: `${boxLeft}px`,
        top: `${boxTop}px`,
        width: `${bw}px`,
        height: `${bh}px`,
        transform: '',
        opacity: '',
      })

      if (still) {
        const end = layout(stateAt(1, bw, bh), bw, bh, base)
        clip.style.clipPath = end.clip
        photo.style.transform = end.photo
        mark.style.transform = end.mark
        retire()
        text()
        return
      }

      // the way in: the first screen's photo (the whole photo, focal point in the middle) is held
      // where it stands while the first screen goes up, and grows into the stage's hero frame as the
      // stage comes up under it. Measured by layout, not by its rect, so its entry swell is ignored.
      const intro = first && start > 1 ? start : 0
      const whole = frameOf('whole', bw, bh)
      const hero = frameOf('hero', bw, bh)
      const introState = (u: number): State => {
        const e = ease(u)
        return {
          fw: lerp(whole.w, hero.w, e),
          fh: lerp(whole.h, hero.h, e),
          fx: CENTRE.x,
          fy: CENTRE.y,
          shape: e < 0.5 ? 'whole' : 'hero',
          line: 0,
        }
      }

      // the frame, the photo and the mark: the way in, then the walk, as one sampled motion
      const total = intro + walk
      const keys = { clip: [] as Keyframe[], photo: [] as Keyframe[], mark: [] as Keyframe[] }
      for (let i = 0; i <= SAMPLES; i++) {
        const o = i / SAMPLES
        const at = o * total
        const st = at < intro ? introState(at / intro) : stateAt((at - intro) / walk, bw, bh)
        const l = layout(st, bw, bh, base)
        keys.clip.push({ offset: o, clipPath: l.clip })
        keys.photo.push({ offset: o, transform: l.photo })
        keys.mark.push({ offset: o, transform: l.mark })
      }
      const from0 = start - intro
      anims.push(play(clip, keys.clip, from0, start + walk))
      anims.push(play(photo, keys.photo, from0, start + walk))
      anims.push(play(mark, keys.mark, from0, start + walk))

      if (first && intro) {
        let y = 0
        let x = 0
        for (let e: HTMLElement | null = first; e; e = e.offsetParent as HTMLElement | null) {
          y += e.offsetTop
          x += e.offsetLeft
        }
        // where the first photo stands on the screen at the top of the page
        const v0 = { x, y: y - from0, w: first.offsetWidth }
        const lk: Keyframe[] = []
        for (let i = 0; i <= RISE_SAMPLES; i++) {
          const u = i / RISE_SAMPLES
          const e = ease(u)
          const r = layout(introState(u), bw, bh, base).rect
          // the stage's frame once the stage is pinned
          const v1 = { x: boxLeft + r.x, y: boxTop + r.y, w: r.w }
          const v = { x: lerp(v0.x, v1.x, e), y: lerp(v0.y, v1.y, e), w: lerp(v0.w, v1.w, e) }
          // until it is pinned, the photo's layer comes up with the track
          lk.push({ offset: u, transform: place(v, r, boxLeft, boxTop + intro * (1 - u)) })
        }
        anims.push(play(lift, lk, from0, start, 'backwards'))
        // the first screen's photo hands over to this one on the first pixel of scroll
        const step = [{ opacity: 0 }, { opacity: 1 }]
        anims.push(play(lift, step, from0, from0 + 2))
        for (const el of first.parentElement?.querySelectorAll('img, .apx-cross') ?? [])
          anims.push(play(el, [...step].reverse(), from0, from0 + 2))
      }

      // the landing: from the whole photo in the stage onto the editor's photo, which comes up with
      // the demo's paper at the scroll's own speed. Until the editor is there, the photo stays put.
      const rise = start + walk
      const land = rise + vh + extra
      if (img && ready) {
        const r = img.getBoundingClientRect()
        // the editor's photo on the page; on the screen it stands at `top - scroll`
        const end = { x: r.left, top: r.top + window.scrollY, w: r.width }
        const from = layout(stateAt(1, bw, bh), bw, bh, base).rect
        const fx = boxLeft + from.x
        const fy = boxTop + from.y
        const lk: Keyframe[] = []
        for (let i = 0; i <= RISE_SAMPLES; i++) {
          const u = i / RISE_SAMPLES
          const e = ease(u)
          // the editor's photo moves up with the page; the photo closes on it
          const v = {
            x: lerp(fx, end.x, e),
            y: lerp(fy, end.top - lerp(rise, land, u), e),
            w: lerp(from.w, end.w, e),
          }
          lk.push({ offset: u, transform: place(v, from, boxLeft, boxTop) })
        }
        anims.push(play(lift, lk, rise, land, 'forwards'))
        // landed: the editor's own photo is under it, so it goes in one step
        anims.push(
          play(
            lift,
            [
              { offset: 0, opacity: 1 },
              { offset: 0.999, opacity: 1 },
              { offset: 1, opacity: 0 },
            ],
            rise,
            land,
            'forwards'
          )
        )
      }
      retire()
      sync()
    }

    // the readout and the sentence follow the scroll; without a scroll timeline the motion does too
    let raf = 0
    const sync = () => {
      raf = 0
      text()
      if (scrollTimeline) return
      // unclamped, so each animation's fill decides what shows before and after its range
      for (const a of anims) {
        const [from, to] = a.range ?? [0, 1]
        a.currentTime = ((window.scrollY - from) / (to - from)) * 1000
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }

    // measured again when the box, the page or the editor's photo changes size, and once loaded
    let pending = 0
    const later = () => {
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(build)
    }
    const watch = new ResizeObserver(later)
    watch.observe(box)
    watch.observe(document.body)
    // the demo mounts its editor when it comes near; its photo is watched from then on
    let hooked: HTMLImageElement | null = null
    const hook = () => {
      const img = target()
      if (!img || img === hooked) return
      hooked?.removeEventListener('load', later)
      hooked = img
      img.addEventListener('load', later)
      watch.observe(img)
      later()
    }
    const seen = new MutationObserver(hook)
    seen.observe(document.body, { childList: true, subtree: true })
    hook()
    window.addEventListener('load', later)
    void document.fonts?.ready.then(later)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      watch.disconnect()
      seen.disconnect()
      hooked?.removeEventListener('load', later)
      window.removeEventListener('load', later)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      anims.forEach((a) => a.cancel())
    }
  }, [open, demo])

  return (
    <section ref={trackRef} className="apx-walk" data-dark data-sp-stop>
      <div className="apx-walk__stage">
        <div className="apx-walk__text">
          {lines.map((line, i) => (
            <p key={line} className="apx-walk__line" data-on={i === 0 ? '' : undefined}>
              {line}
            </p>
          ))}
          <p className="apx-walk__read" aria-hidden="true">
            <span ref={nameRef}>Homepage hero</span>
            <span ref={ratioRef}>2.33 : 1</span>
            <span>
              object-position <span ref={posRef}>50% 50%</span>
            </span>
          </p>
        </div>
        <div ref={boxRef} className="apx-walk__box" />
      </div>
      {/* the photo's own layer, above the stage and above the demo that slides over it */}
      <div className="apx-walk__float" aria-hidden="true">
        <div ref={liftRef} className="apx-walk__lift">
          <div ref={clipRef} className="apx-walk__clip">
            {/* eslint-disable-next-line @next/next/no-img-element -- one fixed-size image moved by transforms */}
            <img ref={photoRef} className="apx-walk__photo" src={PHOTO.src} alt="" />
          </div>
          <span ref={markRef} className="apx-walk__mark" />
        </div>
      </div>
    </section>
  )
}
