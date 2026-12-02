'use client'

import { type CSSProperties, useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'
import {
  type DropsStage,
  startDropsStage,
  supportsDrops,
} from '@/components/canvas/liquid-hero/drops-stage'

import { screenH } from './screen'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

type Pt = { x: number; y: number }

/**
 * The story, one event at a time, each a stretch of the pinned scroll (owner, 2026-12-02: "more
 * storytelling, more leading the eye, a locked screen, the scroll matters more"). Lengths are in
 * steps; the whole pinned scroll is TOTAL steps.
 */
const SEGMENTS = [
  ['rest', 0.25],
  ['go1', 0.75], // the first small drop leaves the big one for the brief
  ['fold', 0.45], // the brief folds into a strip on it
  ['cap1', 0.2], // where it goes is written
  ['carry1', 0.7],
  ['work1', 0.45], // the job is underlined while it works
  ['retype1', 0.35], // the strip is rewritten: "a file and a few sentences"
  ['back1', 0.7],
  ['stack1', 0.2], // the file is laid on the stack
  ['text1', 0.6],
  ['type2', 0.3], // the big drop writes the next brief itself
  ['take2', 0.4],
  ['cap2', 0.2],
  ['carry2', 0.7],
  ['work2', 0.45],
  ['retype2', 0.35],
  ['back2', 0.7],
  ['stack2', 0.2],
  ['text2', 0.6],
  ['text3', 0.6],
  ['end', 0.3],
] as const
type Seg = (typeof SEGMENTS)[number][0]
const STARTS = new Map<Seg, [number, number]>()
let TOTAL = 0
for (const [name, len] of SEGMENTS) {
  STARTS.set(name, [TOTAL, len])
  TOTAL += len
}
/** how far into a segment the play-head is, 0..1 */
const at = (s: number, name: Seg) => {
  const [from, len] = STARTS.get(name) ?? [0, 1]
  return clamp01((s - from) / len)
}
/**
 * The play-head follows the scroll, but never faster than this (steps a second): a fling still
 * passes every stop in order, just quicker, so no event is skipped (owner, 2026-11-27: on a fast
 * scroll the drop could not be noticed or understood). Faster than this the liquid of a small drop
 * tears into beads on its way.
 */
const PACE = 1.2

/**
 * Rule 4, "one session, one topic, one agent": the only liquid on the page, the hero's own. The big
 * drop is the session that keeps the direction. The screen is pinned and the scroll tells what
 * happens, one thing at a time: a small drop takes the brief that came from rule 3 (it folds into a
 * strip on the drop), carries it to one job, works there, comes back with the strip rewritten into
 * "a file and a few sentences" and lays it on a stack; only then is the paragraph about it written.
 * The next round the big drop writes the brief itself. Everything plays back when scrolled up.
 * Without the pin (short screens, reduced motion) the plate stands in its end state.
 */
export function SessionsDrop({
  say,
  main,
  caps,
  file,
  brief,
  briefLines,
  notes,
}: {
  say: string[]
  main: string
  caps: string[]
  file: string
  brief: string
  briefLines: string[]
  notes: string[]
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const holder = holderRef.current
    const track = stage?.parentElement
    const plate = stage?.closest<HTMLElement>('.ag-r4')
    if (!stage || !holder || !track || !plate) return
    const reducedQ = matchMedia('(prefers-reduced-motion: reduce)')
    const q = <T extends HTMLElement>(sel: string) => stage.querySelector<T>(sel)
    const qa = (sel: string) => Array.from(stage.querySelectorAll<HTMLElement>(sel))
    const lead = q('.ag-r4__lead')
    const slot = q('.ag-r4__notes')
    const reel = q('.ag-r4__reel')
    const noteEls = qa('.ag-r4__tx')
    const capEls = qa('[data-cap]')
    const capTyped = capEls.map((el) => el.querySelector<HTMLElement>('[data-typed]'))
    const capRest = capEls.map((el) => el.querySelector<HTMLElement>('[data-rest]'))
    const strips = qa('[data-strip]')
    const stackEls = qa('[data-stack]')
    const mainEl = q('.ag-r4__main')
    const briefEl = q('.ag-r4__brief')
    if (!lead || !slot || !reel || !briefEl) return

    // ---------- the geometry, in the stage's own px ----------
    let W = 0
    let H = 0
    let R = 0
    let phone = false
    let home: Pt = { x: 0, y: 0 }
    let radii: number[] = []
    let jobs: Pt[] = []
    /** where the first drop meets the brief, and where the second strip is written */
    let pick: Pt = { x: 0, y: 0 }
    let bud: Pt = { x: 0, y: 0 }
    type Box = { x: number; y: number; w: number; h: number; rot: number }
    let briefBox: Box = { x: 0, y: 0, w: 0, h: 0, rot: 0 }
    let stackBox: Box[] = []
    /** the brief's padding and title size, and the strip's, for the fold */
    let pad: [number[], number[]] = [[], []]
    let titleSize: [number, number] = [0, 0]
    let reelSteps: number[] = []
    const px = (el: Element | null, prop: string) =>
      el ? parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0 : 0
    const padOf = (el: HTMLElement) =>
      ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'].map((p) => px(el, p))
    const rotOf = (el: HTMLElement) => {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
      return (Math.atan2(m.b, m.a) * 180) / Math.PI
    }

    const measure = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      phone = W <= 700
      // the lead (title and notes) is laid out by CSS; the scene takes what is left
      const leadBottom = lead.offsetTop + lead.offsetHeight
      if (phone) {
        const top = leadBottom + 16
        const bottom = H - 14
        const h = Math.max(160, bottom - top)
        R = Math.min(W * 0.22, h * 0.32)
        home = { x: W - W * 0.0667 - R * 1.02, y: top + h * 0.55 }
        radii = [R * 0.32, R * 0.27]
        // the jobs are a column on the left, each drop working just under its caption
        capEls.forEach((el, i) => {
          el.style.left = ''
          el.style.top = `${top + h * (0.06 + i * 0.34)}px`
        })
      } else {
        R = Math.min(H * 0.27, W * 0.17)
        // on wide screens the drop keeps to the content column (--ag-w in agents.css), not the screen
        const margin = W * 0.0667
        const colW = Math.min(W - 2 * margin, Math.max(1440, H * 1.5))
        const colX = (W - colW) / 2
        home = { x: colX + colW * 0.66, y: H * 0.55 }
        radii = [R * 0.3, R * 0.25]
        // the jobs are a row under the notes, the second just past where the first drop works
        // (on short screens the row comes up as far as it must for its drops to stay on screen)
        const capY = Math.min(H - radii[0] * 1.3 - 8, Math.max(H * 0.84, leadBottom + 40))
        const x0 = capEls[0]?.offsetLeft ?? 0
        capEls.forEach((el) => (el.style.top = `${capY}px`))
        const w0 = capEls[0]?.offsetWidth ?? 0
        if (capEls[1]) capEls[1].style.left = `${x0 + w0 + radii[0] * 3.6 + 40}px`
      }
      jobs = capEls.map((cap, i) => {
        const r = radii[i]
        const x = cap.offsetLeft
        const y = cap.offsetTop
        return phone
          ? { x: x + r * 1.6, y: y + cap.offsetHeight + r * 1.5 }
          : { x: x + cap.offsetWidth + r * 1.8, y: y + cap.offsetHeight / 2 }
      })
      // the big drop's own label on its upper edge; the stack by its lower left
      if (mainEl) {
        // on a phone it keeps inside the screen's margin, however long the language makes it
        const left = phone
          ? Math.min(home.x - R * 1.15, W * (1 - 0.0667) - mainEl.offsetWidth)
          : home.x - R * 0.2
        mainEl.style.left = `${left}px`
        mainEl.style.top = `${home.y - R * (phone ? 1.42 : 1.18)}px`
      }
      stackEls.forEach((el, i) => {
        if (phone) {
          el.style.left = `${W * 0.0667 + i * 6}px`
          el.style.top = `${H - 14 - el.offsetHeight - 8 - i * 8}px`
        } else {
          el.style.left = `${home.x - R * 0.95 + i * 7}px`
          el.style.top = `${home.y + R * 0.78 - i * 9}px`
        }
      })
      stackBox = stackEls.map((el) => ({
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
        rot: -3 + (i2r[stackEls.indexOf(el)] ?? 0),
      }))
      briefBox = {
        x: briefEl.offsetLeft,
        y: briefEl.offsetTop,
        w: briefEl.offsetWidth,
        h: briefEl.offsetHeight,
        rot: rotOf(briefEl),
      }
      const r0 = radii[0]
      pick = { x: briefBox.x + briefBox.w - r0 * 0.6, y: briefBox.y + r0 * 0.4 }
      // below the middle of its left side: its strip is written there, clear of the title above
      bud = { x: home.x - R - radii[1] * 1.9, y: home.y + R * 0.3 }
      const strip = strips[0]
      if (strip) {
        pad = [padOf(briefEl), padOf(stackEls[0] ?? strip)]
        titleSize = [
          px(briefEl.querySelector('b'), 'font-size'),
          px(stackEls[0] ?? null, 'font-size'),
        ]
      }
      // on a phone the notes come one at a time: each pushes the one before up and out of the slot
      if (phone && playing) {
        const hs = noteEls.map((el) => el.offsetHeight)
        const gap = px(noteEls[1] ?? null, 'margin-top')
        slot.style.height = `${Math.max(...hs, 0)}px`
        reelSteps = hs.map((_, i) => hs.slice(0, i).reduce((a, b) => a + b + gap, 0))
      } else {
        slot.style.height = ''
        reelSteps = noteEls.map(() => 0)
      }
    }
    /** each stacked file's turn on top of the stack's own tilt (agents.css .ag-r4__stack) */
    const i2r = [0, 4, -1]

    // ---------- the play-head ----------
    let playing = false
    let want = 0
    let s = 0
    let lastT = 0
    const requested = () => {
      if (!playing) return TOTAL
      if (plate.hasAttribute('data-wait')) return 0
      const r = track.getBoundingClientRect()
      const vh = screenH()
      return clamp01(-r.top / Math.max(1, r.height - vh)) * TOTAL
    }

    // ---------- the strips: what they say ----------
    // a strip holds the brief's title and lines, the file's words, and a caret
    const stripParts = strips.map((el) => ({
      el,
      title: el.querySelector<HTMLElement>('[data-title]'),
      lines: Array.from(el.querySelectorAll<HTMLElement>('[data-line]')),
      file: el.querySelector<HTMLElement>('[data-file]'),
      caret: el.querySelector<HTMLElement>('[data-caret]'),
      shown: '',
    }))
    const titleText = brief
    /** k: 0 the title whole .. 0.4 erased .. 1 the file's words typed */
    const retype = (i: number, k: number, typing: number | null = null) => {
      const p = stripParts[i]
      if (!p.title || !p.file || !p.caret) return
      let t = titleText
      let f = ''
      if (typing !== null) t = titleText.slice(0, Math.round(titleText.length * typing))
      else if (k < 0.4) t = titleText.slice(0, Math.ceil(titleText.length * (1 - k / 0.4)))
      else {
        t = ''
        f = file.slice(0, Math.floor(file.length * ((k - 0.4) / 0.6)))
      }
      const key = `${t}|${f}`
      if (key !== p.shown) {
        p.title.textContent = t
        p.file.textContent = f
        p.shown = key
      }
      p.el.toggleAttribute('data-file-on', t === '' && (k > 0.4 || f !== ''))
      const editing = typing !== null ? typing > 0 && typing < 1 : k > 0 && k < 1
      p.caret.hidden = !editing
      ;(t === '' && k >= 0.4 ? p.file : p.title).after(p.caret)
    }

    // ---------- each frame ----------
    const place = (now: number) => {
      const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0
      lastT = now
      want = requested()
      const step = PACE * dt
      s = playing ? (Math.abs(want - s) <= step ? want : s + Math.sign(want - s) * step) : TOTAL

      // the captions are written as their drop sets off; the job is underlined while it works
      ;[1, 2].forEach((n, i) => {
        const typed = at(s, `cap${n}` as Seg)
        const text = caps[i] ?? ''
        const cut = Math.round(text.length * typed)
        if (capTyped[i] && capTyped[i].textContent !== text.slice(0, cut)) {
          capTyped[i].textContent = text.slice(0, cut)
          if (capRest[i]) capRest[i].textContent = text.slice(cut)
        }
        capEls[i]?.style.setProperty('--on', at(s, `work${n}` as Seg).toFixed(3))
      })

      // the notes are written a line at a time, once the drops rest
      noteEls.forEach((el, i) => {
        const k = at(s, `text${i + 1}` as Seg)
        // on a phone the first part of each later note's stretch pushes the one before out
        // (it comes in from below as the one before goes up)
        const slide = phone && i > 0 ? glide(k / 0.4) : 1
        const write = phone && i > 0 ? clamp01((k - 0.15) / 0.85) : k
        el.style.setProperty('--w', write.toFixed(3))
        if (phone && playing && i > 0 && k > 0) {
          reel.style.transform = `translateY(${-lerp(reelSteps[i - 1], reelSteps[i], slide).toFixed(1)}px)`
        }
      })
      if (!phone || !playing || at(s, 'text2') === 0) reel.style.transform = ''

      // the brief is gone once the first drop has it
      const fold = at(s, 'fold')
      stage.toggleAttribute('data-took', fold > 0)

      // where each small drop is drawn to
      const d1 = drop1()
      const d2 = drop2()
      targetsNow = [home, d1, d2]

      // strip 1: the brief folding, carried, rewritten, laid on the stack
      const s1 = stripParts[0]
      if (s1) {
        const on = fold > 0 && at(s, 'stack1') < 1
        s1.el.hidden = !on
        if (on) {
          // the brief's lines go, the last first, a whole line at a time
          const gone = Math.floor(clamp01(fold / 0.55) * s1.lines.length)
          s1.lines.forEach((ln, j) => (ln.hidden = j >= s1.lines.length - gone))
          const z = glide((fold - 0.55) / 0.45)
          retype(0, at(s, 'retype1'))
          ride(s1.el, 0, d1, z, at(s, 'stack1'))
        }
      }
      // strip 2: written by the big drop, taken, carried, rewritten, laid on the stack
      const s2 = stripParts[1]
      if (s2) {
        const on = at(s, 'type2') > 0 && at(s, 'stack2') < 1
        s2.el.hidden = !on
        if (on) {
          if (at(s, 'retype2') > 0) retype(1, at(s, 'retype2'))
          else retype(1, 0, at(s, 'type2'))
          // it is written beside the big drop's edge, where the second drop then comes for it
          ride(s2.el, 1, at(s, 'take2') < 1 ? bud : d2, 1, at(s, 'stack2'))
        }
      }
      stackEls.forEach((el, i) => el.toggleAttribute('data-on', at(s, `stack${i + 1}` as Seg) >= 1))
    }

    // the first drop: to the brief, to its job, home
    const drop1 = (): Pt => {
      const r0 = radii[0]
      const job = jobs[0] ?? home
      const there = (p: Pt, q2: Pt, k: number) => ({
        x: lerp(p.x, q2.x, glide(k)),
        y: lerp(p.y, q2.y, glide(k)),
      })
      if (at(s, 'back1') > 0) return there(job, home, at(s, 'back1'))
      if (at(s, 'carry1') > 0) return there(pick, job, at(s, 'carry1'))
      if (at(s, 'go1') > 0) {
        // leave the big drop's edge first, then run to the brief
        const k = at(s, 'go1')
        const edge = { x: home.x - R + r0 * 0.4, y: home.y + R * 0.3 }
        return k < 0.25 ? there(home, edge, k / 0.25) : there(edge, pick, (k - 0.25) / 0.75)
      }
      return home
    }
    // the second: out to the strip the big drop wrote, to its job, home
    const drop2 = (): Pt => {
      const job = jobs[1] ?? home
      const there = (p: Pt, q2: Pt, k: number) => ({
        x: lerp(p.x, q2.x, glide(k)),
        y: lerp(p.y, q2.y, glide(k)),
      })
      if (at(s, 'back2') > 0) return there(job, home, at(s, 'back2'))
      if (at(s, 'carry2') > 0) return there(bud, job, at(s, 'carry2'))
      if (at(s, 'take2') > 0) return there(home, bud, at(s, 'take2'))
      return home
    }

    /**
     * Places a strip: riding on its drop (top left a little above and right of the drop), or for the
     * first strip on its way from the brief's box (z 0) to the drop (z 1); at `land` 1 it lies
     * exactly where its stacked file lies, which then takes over.
     */
    const ride = (el: HTMLElement, i: number, d: Pt, z: number, land: number) => {
      const r = radii[i]
      // on a phone it hangs under its drop, so it never lies on the job's caption above the drop
      const onDrop = phone
        ? { x: d.x - el.offsetWidth / 2, y: d.y + r * 1.1 }
        : { x: d.x + r * 0.35, y: d.y - r * 1.15 - el.offsetHeight }
      const tilt = i === 0 ? -4 : 4
      let x = onDrop.x
      let y = onDrop.y
      let rot = tilt
      if (i === 0 && z < 1) {
        x = lerp(briefBox.x, onDrop.x, z)
        y = lerp(briefBox.y, onDrop.y, z)
        rot = lerp(briefBox.rot, tilt, z)
        el.style.padding = pad[0].map((p, j) => `${lerp(p, pad[1][j], z).toFixed(1)}px`).join(' ')
        el.style.setProperty('--title', `${lerp(titleSize[0], titleSize[1], z).toFixed(2)}px`)
        el.style.width = z === 0 ? `${briefBox.w}px` : ''
        el.style.setProperty('--z', z.toFixed(3))
      } else {
        el.style.removeProperty('--z')
        el.style.padding = ''
        el.style.removeProperty('--title')
        el.style.width = ''
      }
      if (land > 0) {
        const b = stackBox[i]
        if (b) {
          const k = glide(land)
          x = lerp(x, b.x, k)
          y = lerp(y, b.y, k)
          rot = lerp(rot, b.rot, k)
        }
      }
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`
    }

    // ---------- the liquid ----------
    let targetsNow: Pt[] = []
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
        frame: () => ({ targets: targetsNow.length ? targetsNow : [home, home, home], rects: [] }),
        onFail: free,
      })
    }

    // the page's own loop runs while the plate is near the screen
    let raf = 0
    let near = false
    const loop = (now: number) => {
      raf = 0
      place(now)
      if (near) raf = requestAnimationFrame(loop)
    }
    // pinned where the small viewport is tall enough (screen.ts: never innerHeight, which moves with
    // the iPhone's bar); a little hysteresis so a screen right at the edge does not flip
    const mode = () => {
      const h = screenH()
      const tall = playing ? h >= 600 : h >= 620
      const was = playing
      playing = !reducedQ.matches && tall
      stage.toggleAttribute('data-play', playing)
      track.toggleAttribute('data-pin', playing)
      s = playing ? requested() : TOTAL
      if (was !== playing) measure()
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        if (near && !liquid) start()
        else if (!near && liquid) free()
        // leaving (a fast scroll may leave the play-head behind): stand where the scroll is, so the
        // stack is whole when the file goes over to rule 5 (file-to-doc.tsx)
        if (!near) {
          s = requested()
          place(performance.now())
        }
        if (near && !raf) {
          lastT = 0
          // arriving from far away (a jump, a link): start where the scroll is, not from the top
          s = requested()
          raf = requestAnimationFrame(loop)
        }
      },
      { rootMargin: '50% 0px' }
    )
    io.observe(stage)

    let restart = 0
    const resized = () => {
      measure()
      clearTimeout(restart)
      restart = window.setTimeout(() => liquid && start(), 200)
    }
    const changed = () => {
      mode()
      resized()
    }
    mode()
    measure()
    void document.fonts.ready.then(measure)
    place(performance.now())
    const unResize = onResize(changed)
    reducedQ.addEventListener('change', changed)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      free()
      clearTimeout(restart)
      unResize()
      reducedQ.removeEventListener('change', changed)
    }
  }, [brief, caps, file])

  return (
    <div ref={stageRef} className="ag-r4__stage">
      <div ref={holderRef} className="ag-r4__liquid" aria-hidden="true" />
      <div className="ag-r4__lead">
        <h2 className="ag-say ag-r4__say">
          {say.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </h2>
        <div className="ag-r4__notes">
          <div className="ag-r4__reel">
            {notes.map((note, i) => (
              <p key={i} className="ag-tx ag-r4__tx">
                {note}
              </p>
            ))}
          </div>
        </div>
      </div>
      <p className="ag-r4__main">{main}</p>
      {caps.map((cap, i) => (
        <p
          key={cap}
          className="ag-r4__cap"
          data-cap={i}
          style={{ '--c': i } as CSSProperties}
          aria-label={cap}
        >
          <span data-typed aria-hidden="true">
            {cap}
          </span>
          <span data-rest aria-hidden="true" />
        </p>
      ))}
      {caps.map((cap, i) => (
        <div
          key={`strip-${cap}`}
          className="ag-slip ag-r4__strip"
          data-strip={i}
          aria-hidden="true"
          hidden
        >
          <b data-title>{brief}</b>
          {i === 0 &&
            briefLines.map((line) => (
              <span key={line} data-line>
                {line}
              </span>
            ))}
          <span data-file />
          <i data-caret hidden />
        </div>
      ))}
      {caps.map((_, i) => (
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
