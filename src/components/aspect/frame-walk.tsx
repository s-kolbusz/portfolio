'use client'

import { useEffect, useRef } from 'react'

import { screenH } from '@/components/agents/screen'

/** the photo's size in pixels and its subject (the fisherman), in percent of the photo */
const PHOTO = { w: 2000, h: 1125, subject: { x: 17, y: 38 } }

/** the three layouts the plugin's README names */
const SHAPES = {
  hero: { name: 'Homepage hero', w: 21, h: 9 },
  card: { name: 'Product card', w: 1, h: 1 },
  mobile: { name: 'Mobile feature', w: 9, h: 16 },
} as const
type ShapeKey = keyof typeof SHAPES

/**
 * The walk, as shares of the scene's scroll: each step holds or moves from one state to the next.
 * A state is a layout shape and a focal point; `line` is which of the two sentences stands.
 */
const STEPS: {
  at: number
  shape: ShapeKey
  focal: { x: number; y: number }
  line: 0 | 1 | 2 | 3
}[] = [
  { at: 0, shape: 'hero', focal: { x: 50, y: 50 }, line: 0 },
  { at: 0.06, shape: 'hero', focal: { x: 50, y: 50 }, line: 0 },
  { at: 0.16, shape: 'card', focal: { x: 50, y: 50 }, line: 1 },
  { at: 0.22, shape: 'card', focal: { x: 50, y: 50 }, line: 1 },
  { at: 0.32, shape: 'mobile', focal: { x: 50, y: 50 }, line: 1 },
  { at: 0.38, shape: 'mobile', focal: { x: 50, y: 50 }, line: 1 },
  { at: 0.4, shape: 'mobile', focal: { x: 50, y: 50 }, line: 2 },
  { at: 0.52, shape: 'mobile', focal: PHOTO.subject, line: 2 },
  { at: 0.56, shape: 'mobile', focal: PHOTO.subject, line: 2 },
  { at: 0.58, shape: 'mobile', focal: PHOTO.subject, line: 3 },
  { at: 0.68, shape: 'card', focal: PHOTO.subject, line: 3 },
  { at: 0.74, shape: 'card', focal: PHOTO.subject, line: 3 },
  { at: 0.86, shape: 'hero', focal: PHOTO.subject, line: 3 },
  { at: 1, shape: 'hero', focal: PHOTO.subject, line: 3 },
]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** the frame of a shape inside a box of `bw` × `bh`: the hero spans the width, the others the height */
function frameOf(shape: ShapeKey, bw: number, bh: number) {
  const s = SHAPES[shape]
  const r = s.w / s.h
  if (shape === 'hero') {
    const w = Math.min(bw, bh * r)
    return { w, h: w / r }
  }
  const h = Math.min(bh, bw / r) * (shape === 'card' ? 0.92 : 1)
  return { w: h * r, h }
}

/** the state at `t` (0..1): frame size, focal point, the name to show and the sentence that stands */
function stateAt(t: number, bw: number, bh: number) {
  let i = 0
  while (i < STEPS.length - 2 && t > STEPS[i + 1].at) i++
  const a = STEPS[i]
  const b = STEPS[i + 1]
  const k = ease(clamp01((t - a.at) / (b.at - a.at || 1)))
  const fa = frameOf(a.shape, bw, bh)
  const fb = frameOf(b.shape, bw, bh)
  return {
    fw: lerp(fa.w, fb.w, k),
    fh: lerp(fa.h, fb.h, k),
    fx: lerp(a.focal.x, b.focal.x, k),
    fy: lerp(a.focal.y, b.focal.y, k),
    name: a.shape === b.shape || k < 0.5 ? SHAPES[a.shape].name : SHAPES[b.shape].name,
    line: k < 0.5 ? a.line : b.line,
  }
}

/**
 * Where everything stands for a state, by the same rule a browser uses for `object-fit: cover` with
 * `object-position` at the focal point: the photo is scaled to cover the frame, and the focal point of
 * the photo sits at the same share of the frame. The frame is centred in the box.
 */
function layout(st: ReturnType<typeof stateAt>, bw: number, bh: number, base: number) {
  const iw = Math.max(st.fw, st.fh * (PHOTO.w / PHOTO.h))
  const ih = iw * (PHOTO.h / PHOTO.w)
  const left = (bw - st.fw) / 2
  const top = (bh - st.fh) / 2
  const ix = left + (st.fw - iw) * (st.fx / 100)
  const iy = top + (st.fh - ih) * (st.fy / 100)
  return {
    clip: `inset(${top.toFixed(2)}px ${(bw - left - st.fw).toFixed(2)}px ${(bh - top - st.fh).toFixed(2)}px ${left.toFixed(2)}px)`,
    photo: `translate(${ix.toFixed(2)}px, ${iy.toFixed(2)}px) scale(${(iw / base).toFixed(5)})`,
    mark: `translate(${(left + (st.fx / 100) * st.fw).toFixed(2)}px, ${(top + (st.fy / 100) * st.fh).toFixed(2)}px)`,
  }
}

const SAMPLES = 120

/**
 * Scene 1 of the aspect-preview page, rough build for the owner's motion check (2026-12-05).
 * One photo of fixed size; the frame is a hard clip; the scroll through the scene's track moves the
 * frame through the README's three layouts at the centre focal point (the fisherman leaves the frame), then
 * the focal point travels to the fisherman while the frame stands, and the frame opens back to the hero.
 * The motion is sampled from the cover maths at measure time and played by the browser on the page's
 * scroll (a ScrollTimeline), so a pinned stage on the iPhone gets no script a frame behind it.
 */
export function FrameWalk({ lines, alt }: { lines: string[]; alt: string }) {
  const trackRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const clipRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<HTMLImageElement>(null)
  const markRef = useRef<HTMLSpanElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const ratioRef = useRef<HTMLSpanElement>(null)
  const posRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const track = trackRef.current
    const box = boxRef.current
    const clip = clipRef.current
    const photo = photoRef.current
    const mark = markRef.current
    if (!track || !box || !clip || !photo || !mark) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollTimeline = typeof ScrollTimeline !== 'undefined'

    let anims: Animation[] = []
    let bw = 0
    let bh = 0
    let start = 0
    let length = 1
    const base = 1000

    const pageTop = (el: HTMLElement) => {
      let y = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
        y += e.offsetTop
      return y
    }

    const progress = () => clamp01((window.scrollY - start) / length)

    let shown = -1
    const text = () => {
      const st = stateAt(still ? 1 : progress(), bw, bh)
      if (nameRef.current) nameRef.current.textContent = st.name
      if (ratioRef.current) ratioRef.current.textContent = `${(st.fw / st.fh).toFixed(2)} : 1`
      if (posRef.current) posRef.current.textContent = `${Math.round(st.fx)}% ${Math.round(st.fy)}%`
      if (st.line !== shown) {
        shown = st.line
        track
          .querySelectorAll('.apx-walk__line')
          .forEach((el, i) => el.toggleAttribute('data-on', i === st.line))
      }
      return st
    }

    const build = () => {
      anims.forEach((a) => a.cancel())
      anims = []
      bw = box.clientWidth
      bh = box.clientHeight
      photo.style.width = `${base}px`
      start = pageTop(track)
      length = Math.max(1, track.offsetHeight - screenH())

      if (still) {
        const end = layout(stateAt(1, bw, bh), bw, bh, base)
        clip.style.clipPath = end.clip
        photo.style.transform = end.photo
        mark.style.transform = end.mark
        text()
        return
      }

      const keys = { clip: [] as Keyframe[], photo: [] as Keyframe[], mark: [] as Keyframe[] }
      for (let i = 0; i <= SAMPLES; i++) {
        const o = i / SAMPLES
        const l = layout(stateAt(o, bw, bh), bw, bh, base)
        keys.clip.push({ offset: o, clipPath: l.clip })
        keys.photo.push({ offset: o, transform: l.photo })
        keys.mark.push({ offset: o, transform: l.mark })
      }
      const play = (el: Element, k: Keyframe[]) => {
        if (scrollTimeline) {
          return el.animate(k, {
            fill: 'both',
            easing: 'linear',
            timeline: new ScrollTimeline({ source: document.documentElement, axis: 'block' }),
            rangeStart: `${start.toFixed(1)}px`,
            rangeEnd: `${(start + length).toFixed(1)}px`,
          } as KeyframeAnimationOptions)
        }
        const a = el.animate(k, { duration: 1000, fill: 'both', easing: 'linear' })
        a.pause()
        return a
      }
      anims = [play(clip, keys.clip), play(photo, keys.photo), play(mark, keys.mark)]
      sync()
    }

    // the readout and the sentence follow the scroll; without a scroll timeline the motion does too
    let raf = 0
    const sync = () => {
      raf = 0
      text()
      if (!scrollTimeline) anims.forEach((a) => (a.currentTime = progress() * 1000))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }

    let seenW = -1
    const watch = new ResizeObserver(() => {
      if (box.clientWidth === seenW && Math.abs(box.clientHeight - bh) < 1) return
      seenW = box.clientWidth
      build()
    })
    watch.observe(box)
    const rebuild = () => build()
    window.addEventListener('load', rebuild)
    void document.fonts?.ready.then(rebuild)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      watch.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('load', rebuild)
      cancelAnimationFrame(raf)
      anims.forEach((a) => a.cancel())
    }
    // the refs are stable; the scene is built once and rebuilt only when its box changes size
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
        <div ref={boxRef} className="apx-walk__box">
          <div ref={clipRef} className="apx-walk__clip">
            {/* eslint-disable-next-line @next/next/no-img-element -- one fixed-size image moved by transforms */}
            <img
              ref={photoRef}
              className="apx-walk__photo"
              src="/images/aspect/fisherman.webp"
              alt={alt}
            />
          </div>
          <span ref={markRef} className="apx-walk__mark" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
