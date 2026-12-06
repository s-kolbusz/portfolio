'use client'

import { useEffect, useRef } from 'react'

import { screenH } from '@/components/agents/screen'

import { HEADLINE, PHOTO } from './photo'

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
const LOW = PHOTO.clear

/**
 * The walk, as shares of the walk's scroll: each step holds or moves from one state to the next.
 * A state is a layout shape and a focal point; `line` is which sentence stands.
 */
const STEPS: {
  at: number
  shape: ShapeKey
  focal: Focal
  line: 0 | 1 | 2 | 3 | 4 | 5
  band?: boolean
}[] = [
  { at: 0, shape: 'hero', focal: CENTRE, line: 0 },
  { at: 0.04, shape: 'hero', focal: CENTRE, line: 0 },
  { at: 0.11, shape: 'card', focal: CENTRE, line: 1 },
  { at: 0.16, shape: 'card', focal: CENTRE, line: 1 },
  { at: 0.23, shape: 'mobile', focal: CENTRE, line: 1 },
  { at: 0.27, shape: 'mobile', focal: CENTRE, line: 1 },
  { at: 0.29, shape: 'mobile', focal: CENTRE, line: 2 },
  { at: 0.37, shape: 'mobile', focal: ON, line: 2 },
  { at: 0.4, shape: 'mobile', focal: ON, line: 2 },
  { at: 0.42, shape: 'mobile', focal: ON, line: 3 },
  { at: 0.49, shape: 'card', focal: ON, line: 3 },
  { at: 0.53, shape: 'card', focal: ON, line: 3 },
  { at: 0.61, shape: 'hero', focal: ON, line: 3 },
  { at: 0.65, shape: 'hero', focal: ON, line: 3 },
  // the headline the hero puts over the photo: at its longest it runs over his feet
  { at: 0.67, shape: 'hero', focal: ON, line: 4, band: true },
  { at: 0.73, shape: 'hero', focal: ON, line: 4, band: true },
  // the focal point goes down; the photo moves under the band and he comes clear of it
  { at: 0.75, shape: 'hero', focal: ON, line: 5, band: true },
  { at: 0.84, shape: 'hero', focal: LOW, line: 5, band: true },
  { at: 0.88, shape: 'hero', focal: LOW, line: 5, band: true },
  { at: 1, shape: 'whole', focal: LOW, line: 5 },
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
/** the way in, as a share of the screen's height; the same as `--apx-intro` in the stylesheet */
const INTRO = 0.9
/** the gap between the readout and the photo under it at the start of the way in */
const GAP = 10
const RISE_SAMPLES = 60

type Ranged = Animation & { range?: [number, number] }

/**
 * Scene 1 of the aspect-preview page, from the first screen to the live editor (owner, 2026-12-05).
 *
 * The way in: the first screen stands, and the ink spreads out of its photo (a hard-edged box that
 * starts as the photo with its caption and grows to the whole screen) while the photo grows into the
 * stage's 21:9 frame and the caption moves to the stage's readout. The first sentence stands when
 * the frame is 21:9.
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
  const stageRef = useRef<HTMLDivElement>(null)
  const inkRef = useRef<HTMLDivElement>(null)
  const readRef = useRef<HTMLParagraphElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const liftRef = useRef<HTMLDivElement>(null)
  const clipRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<HTMLImageElement>(null)
  const markRef = useRef<HTMLSpanElement>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const ratioRef = useRef<HTMLSpanElement>(null)
  const posRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const ink = inkRef.current
    const read = readRef.current
    const box = boxRef.current
    const lift = liftRef.current
    const clip = clipRef.current
    const photo = photoRef.current
    const mark = markRef.current
    if (!track || !stage || !ink || !read || !box || !lift || !clip || !photo || !mark) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollTimeline = typeof ScrollTimeline !== 'undefined'
    const base = 1000
    // the photo's copy for the landing, on the demo's paper (see the landing in build)
    const lander = document.createElement('img')
    lander.src = PHOTO.src
    lander.alt = ''
    lander.className = 'apx-walk__lander'

    let anims: Ranged[] = []
    let bw = 0
    let bh = 0
    let top = 0
    let intro = 0
    let start = 0
    let walk = 1
    let introAt: ((u: number) => State) | null = null

    const pageTop = (el: HTMLElement) => {
      let y = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
        y += e.offsetTop
      return y
    }
    /** an element's place inside `stop`, one of its positioned ancestors, by layout (no transforms) */
    const within = (el: HTMLElement, stop: HTMLElement) => {
      let x = 0
      let y = 0
      for (
        let e: HTMLElement | null = el;
        e && e !== stop;
        e = e.offsetParent as HTMLElement | null
      ) {
        x += e.offsetLeft
        y += e.offsetTop
      }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight }
    }
    /** the editor's photo, once the demo has mounted it */
    const target = () => document.querySelector<HTMLImageElement>(`${demo} .focal-editor img`)

    let shown = -2
    const text = () => {
      const y = window.scrollY
      const inIntro = !still && introAt && y < start
      const st = inIntro
        ? introAt!(clamp01((y - top) / (intro || 1)))
        : stateAt(still ? 1 : clamp01((y - start) / walk), bw, bh)
      if (nameRef.current) nameRef.current.textContent = SHAPES[st.shape].name
      if (ratioRef.current) ratioRef.current.textContent = `${(st.fw / st.fh).toFixed(2)} : 1`
      if (posRef.current) posRef.current.textContent = `${Math.round(st.fx)}% ${Math.round(st.fy)}%`
      // no sentence while the ink spreads; the first one stands once the frame is 21:9
      const line = inIntro ? -1 : st.line
      if (line !== shown) {
        shown = line
        track
          .querySelectorAll('.apx-walk__line')
          .forEach((el, i) => el.toggleAttribute('data-on', i === line))
      }
    }

    const play = (
      el: Element,
      k: Keyframe[],
      from: number,
      to: number,
      fill: FillMode = 'both',
      locked = true,
      manual = false
    ): Ranged => {
      // every part runs on the main thread, in step with the frame's clip (a clip-path cannot run on
      // the compositor): a constant z-index is a property the compositor cannot take, so WebKit
      // keeps the whole animation off it. Otherwise the iPad moved the photo a frame ahead of its
      // frame on a fast scroll (owner, 2026-12-05)
      if (locked) k = k.map((f) => ({ ...f, zIndex: 1 }))
      // the hand-overs (one thing shows as another goes) are all driven by hand, in one frame: run
      // on a scroll timeline next to a hand-driven one, one could go a frame before the other
      if (scrollTimeline && !manual) {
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

    let built: number[] = []
    const build = () => {
      const vh = screenH()
      bw = box.clientWidth
      bh = box.clientHeight
      photo.style.width = `${base}px`

      // the first screen stands (sticky) from where its bottom meets the screen's bottom
      const fig = document.querySelector<HTMLElement>(open)
      const first = fig?.querySelector<HTMLElement>('img') ?? null
      const cap = fig?.querySelector<HTMLElement>('figcaption') ?? null
      const sheet = fig?.closest<HTMLElement>('.sp-open') ?? null
      const sheetH = sheet?.offsetHeight ?? 0
      const pin = Math.min(0, Math.round(vh - sheetH))
      if (sheet) {
        const t = still ? '' : `${pin}px`
        if (sheet.style.top !== t) sheet.style.top = t
      }
      track.toggleAttribute('data-still', still)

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
      const height = `calc(var(--apx-walk-h) + var(--apx-intro) + ${extra}px)`
      if (track.style.height !== height) track.style.height = height
      const margin = `calc(-100svh - ${extra}px)`
      if (paper && paper.style.marginTop !== margin) paper.style.marginTop = margin

      // the track: the way in (the ink spreads over the standing first screen), the walk, its last
      // pinned screen, the demo's rise and the way to the middle
      top = pageTop(track)
      intro = still || !first ? 0 : Math.round(vh * INTRO)
      start = top + intro
      walk = Math.max(1, track.offsetHeight - 2 * vh - extra - intro)
      // the photo's layer stands where the stage's box is
      const boxTop = box.offsetTop
      const boxLeft = box.offsetLeft
      const sheetLeft = sheet?.getBoundingClientRect().left ?? 0
      const p0 = first && sheet ? within(first, sheet) : null
      const c0 = cap && sheet ? within(cap, sheet) : null
      const r0 = within(read, stage)
      // a rebuild swaps every animation; when nothing it is built from has moved, keep what plays.
      // The page's height changes often while scrolling (images and the demo load below), and a
      // needless swap is what showed as a blink on the iPad (owner, 2026-12-05)
      const tr = ready ? img.getBoundingClientRect() : null
      const key = [
        vh,
        bw,
        bh,
        top,
        walk,
        extra,
        boxTop,
        boxLeft,
        sheetH,
        sheetLeft,
        p0?.x,
        p0?.y,
        p0?.w,
        p0?.h,
        c0?.y,
        r0.x,
        r0.y,
        tr?.left,
        tr ? tr.top + window.scrollY : 0,
        tr?.width,
      ].map((v) => v ?? 0)
      // a pixel of drift while scrolling (rounding of a rect read mid-scroll) is not a change
      if (key.length === built.length && key.every((v, i) => Math.abs(v - built[i]) <= 1.5)) return
      built = key
      // the new animations go on before the old ones come off, so no frame shows neither. A new
      // animation starts on the next frame, not now, so the old ones come off once the new are
      // ready; cancelled at once, the iPad showed one frame with neither: both photos, or none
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

      // the band is fixed to the hero's frame, which does not change size while the band shows
      const heroRect = layout(stateAt(STEPS[14].at, bw, bh), bw, bh, base).rect
      if (bandRef.current)
        Object.assign(bandRef.current.style, {
          left: `${heroRect.x}px`,
          top: `${heroRect.y + heroRect.h * (1 - HEADLINE.max)}px`,
          width: `${heroRect.w}px`,
          height: `${heroRect.h * HEADLINE.max}px`,
        })
      bandRef.current?.style.setProperty('--apx-solid', `${(HEADLINE.min / HEADLINE.max) * 100}%`)

      if (still) {
        const end = layout(stateAt(1, bw, bh), bw, bh, base)
        clip.style.clipPath = end.clip
        photo.style.transform = end.photo
        mark.style.transform = end.mark
        introAt = null
        retire()
        text()
        return
      }

      // the way in: the whole photo with the focal point in the middle, as the first screen shows it,
      // closing to the stage's 21:9 frame
      const whole = frameOf('whole', bw, bh)
      const hero = frameOf('hero', bw, bh)
      const introState = (u: number): State => {
        const e = ease(u)
        return {
          fw: lerp(whole.w, hero.w, e),
          fh: lerp(whole.h, hero.h, e),
          fx: CENTRE.x,
          fy: CENTRE.y,
          shape: u < 1 ? 'whole' : 'hero',
          line: 0,
        }
      }
      introAt = intro ? introState : null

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
      anims.push(play(clip, keys.clip, top, start + walk))
      anims.push(play(photo, keys.photo, top, start + walk))
      anims.push(play(mark, keys.mark, top, start + walk))

      // the headline rises out of the hero's bottom edge as its sentence comes in, the solid part
      // first, and sinks back the same way as the frame opens: a hard edge, scrubbed like the rest
      if (bandRef.current) {
        const px = (t: number) => start + t * walk
        const gone = 'inset(100% 0 0 0)'
        const solid = `inset(${((1 - HEADLINE.min / HEADLINE.max) * 100).toFixed(2)}% 0 0 0)`
        const all = 'inset(0% 0 0 0)'
        const marks = [
          { t: 0.655, clipPath: gone },
          { t: 0.675, clipPath: solid },
          { t: 0.7, clipPath: all },
          { t: 0.88, clipPath: all },
          { t: 0.9, clipPath: gone },
        ]
        const from = px(marks[0].t)
        const span = px(marks[marks.length - 1].t) - from
        anims.push(
          play(
            bandRef.current,
            marks.map((m) => ({ offset: (px(m.t) - from) / span, clipPath: m.clipPath })),
            from,
            from + span
          )
        )
      }

      // the photo's layer has two moves (the way in, the landing) and shows only between them. Each
      // is one animation over the whole range, with a stated value at every point: two animations
      // on one property, each meant to hold only on its own side, let the iPad's Safari apply the
      // landing's first frame at the top of the page (owner, 2026-12-05: the photo left behind,
      // full size, over the first screen)
      const moves: { at: number; transform: string }[] = []
      const shows: { at: number; opacity: number }[] = intro ? [] : [{ at: top, opacity: 1 }]
      if (intro && first && fig && p0) {
        // from here the first screen stands and the stage is pinned over it: both in screen terms
        const W = stage.clientWidth
        const H = stage.clientHeight
        const at = (r: { x: number; y: number; w: number; h: number }) => ({
          x: sheetLeft + r.x,
          y: pin + r.y,
          w: r.w,
          h: r.h,
        })
        const v0 = at(p0)
        // the readout starts where the caption stands over the photo, its last line on the caption's
        // line; the ink starts as the photo with the readout over it
        const c = c0 ? at(c0) : { x: v0.x, y: v0.y - GAP - 17, w: 0, h: 17 }
        const r1 = { x: c.x, y: c.y + c.h - r0.h }
        const fy = r1.y - GAP
        const f = { x: v0.x, y: fy, w: v0.w, h: v0.y + v0.h - fy }
        const ik: Keyframe[] = []
        for (let i = 0; i <= RISE_SAMPLES; i++) {
          const u = i / RISE_SAMPLES
          const e = ease(u)
          const r = layout(introState(u), bw, bh, base).rect
          // the photo goes from its place on the first screen to the stage's frame
          const v1 = { x: boxLeft + r.x, y: boxTop + r.y, w: r.w }
          const v = { x: lerp(v0.x, v1.x, e), y: lerp(v0.y, v1.y, e), w: lerp(v0.w, v1.w, e) }
          moves.push({ at: top + u * intro, transform: place(v, r, boxLeft, boxTop) })
          // the ink spreads from there to the whole screen, a hard edge
          const x = lerp(f.x, 0, e)
          const y = lerp(f.y, 0, e)
          const w = lerp(f.w, W, e)
          const h = lerp(f.h, H, e)
          ik.push({
            offset: u,
            clipPath: `inset(${y.toFixed(2)}px ${(W - x - w).toFixed(2)}px ${(H - y - h).toFixed(2)}px ${x.toFixed(2)}px)`,
          })
        }
        anims.push(play(ink, ik, top, start))
        // the readout moves from the caption's place to its own, over the photo all the way
        anims.push(
          play(
            read,
            [
              {
                transform: `translate(${(r1.x - r0.x).toFixed(2)}px, ${(r1.y - r0.y).toFixed(2)}px)`,
              },
              { transform: 'translate(0px, 0px)' },
            ],
            top,
            start,
            'backwards'
          )
        )
        // on the first two pixels of the way in the first screen's photo and caption hand over
        const show = [{ opacity: 0 }, { opacity: 1 }]
        const hide = [{ opacity: 1 }, { opacity: 0 }]
        shows.push({ at: top, opacity: 0 }, { at: top + 2, opacity: 1 })
        for (const el of [ink, read]) anims.push(play(el, show, top, top + 2, 'both', true, true))
        for (const el of fig.querySelectorAll('img, .apx-cross, figcaption'))
          anims.push(play(el, hide, top, top + 2, 'both', true, true))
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
        // the landing is carried by the demo's paper, the page's own scroll, and the animation adds
        // only the closing in, which comes to nothing as it lands. On the stage's pinned layer the
        // whole move was animation, which on the iPad trails the native scroll by a frame: the photo
        // shook against the editor's frame on a fast flick (owner, 2026-12-05)
        const pr = paper!.getBoundingClientRect()
        Object.assign(lander.style, {
          left: `${r.left - pr.left}px`,
          top: `${r.top - pr.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
        })
        if (lander.parentElement !== paper) paper!.append(lander)
        const ks: Keyframe[] = []
        for (let i = 0; i <= RISE_SAMPLES; i++) {
          const u = i / RISE_SAMPLES
          const e = ease(u)
          const s = lerp(rise, land, u)
          // where it stands on the screen: from the stage's frame onto the editor's photo, which
          // stands at `top - scroll`; the paper already carries it there, the rest is the transform
          const sx = lerp(fx, end.x, e)
          const sy = lerp(fy, end.top - s, e)
          const k = lerp(from.w, end.w, e) / end.w
          ks.push({
            offset: u,
            transform: `translate(${(sx - end.x).toFixed(2)}px, ${(sy - (end.top - s)).toFixed(2)}px) scale(${k.toFixed(5)})`,
          })
        }
        anims.push(play(lander, ks, rise, land, 'both', false))
        // the stage's photo hands over to it as the landing starts, and it to the editor's own photo
        // as it lands, each in one frame: the editor's photo is hidden between, so a late frame is
        // only a late arrival, never two photos
        // it goes a pixel after its copy shows (the copy's step is under a pixel in): for that pixel
        // both show, in the same place
        shows.push({ at: rise + 1.2, opacity: 1 }, { at: rise + 1.5, opacity: 0 })
        const between = [
          { offset: 0, opacity: 0, easing: 'step-end' },
          { offset: 0.001, opacity: 1, easing: 'step-end' },
          { offset: 0.999, opacity: 1, easing: 'step-end' },
          { offset: 1, opacity: 0 },
        ]
        anims.push(play(lander, between, rise, land, 'both', false, true))
        anims.push(
          play(
            img,
            between.map((f) => ({ ...f, opacity: 1 - f.opacity })),
            rise,
            land,
            'both',
            false,
            true
          )
        )
      }
      const span = <T extends { at: number }>(list: T[]) => {
        const a0 = list[0].at
        const a1 = list[list.length - 1].at
        return {
          frames: list.map(({ at, ...k }) => ({ ...k, offset: (at - a0) / (a1 - a0 || 1) })),
          a0,
          a1,
        }
      }
      if (moves.length > 1) {
        const m = span(moves)
        anims.push(play(lift, m.frames, m.a0, m.a1))
      }
      if (shows.length > 1) {
        const o = span(shows)
        anims.push(play(lift, o.frames, o.a0, o.a1, 'both', true, true))
      }
      void Promise.all(anims.map((a) => a.ready)).then(retire, retire)
      sync()
    }

    // the readout and the sentence follow the scroll; without a scroll timeline the motion does too
    let raf = 0
    const sync = () => {
      raf = 0
      text()
      // unclamped, so each animation's fill decides what shows before and after its range; on a
      // scroll timeline only the hand-driven ones carry a range
      for (const a of anims) {
        if (!a.range) continue
        const [from, to] = a.range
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
      lander.remove()
    }
  }, [open, demo])

  return (
    <section ref={trackRef} className="apx-walk" data-sp-stop>
      {/* the bar turns light where the ink covers the whole screen: after the way in */}
      <span className="apx-walk__dark" data-dark aria-hidden="true" />
      <div ref={stageRef} className="apx-walk__stage">
        <div ref={inkRef} className="apx-walk__ink" />
        <div className="apx-walk__text">
          {lines.map((line) => (
            <p key={line} className="apx-walk__line">
              {line}
            </p>
          ))}
          <p ref={readRef} className="apx-walk__read" aria-hidden="true">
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
          <div ref={bandRef} className="apx-walk__band">
            <div className="apx-walk__band-range" />
            <div className="apx-walk__band-solid">{HEADLINE.label}</div>
          </div>
          <span ref={markRef} className="apx-walk__mark" />
        </div>
      </div>
    </section>
  )
}
