'use client'

import { useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'
import { useScrollStore } from '@/lib/stores'
import { setWheelFactor } from '@/lib/wheel-speed'

import { screenH } from './screen'
import { hiddenWithin, onScroll, onScrollThread, shownWithin, swaps } from './scroll-swap'
import { touchScreen } from './touch'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** where a line's ink starts and ends, from the top of its line box (the font's real glyph bounds) */
const glyphs = (el: HTMLElement) => {
  const cs = getComputedStyle(el)
  const ctx = document.createElement('canvas').getContext('2d')
  const fs = parseFloat(cs.fontSize)
  const lh = parseFloat(cs.lineHeight) || fs
  if (!ctx) return { top: 0, bottom: lh }
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  const m = ctx.measureText(el.textContent ?? '')
  const base =
    (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
  return { top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent }
}

/**
 * Handoff 1 -> 2 (owner, 2026-12-01): rule 2's paper rises through rule 1's green "done" with a hard
 * line; on paper the word is the agent's plain text, in ink. A terminal caret appears and erases it
 * while it travels, so the path starts from an empty line, not from "done". Then the same caret
 * writes the path: each step's word typed letter by letter, Enter, the next line; after the last
 * step it types "done" again, and only then is it green. Every key is a stretch of the scroll, so
 * the writing follows the reader's scroll, both ways, braked to a typing pace. Without scripts or
 * with reduced motion the path stands written with "done" green as its last line (agents.css).
 */
export function OkToPath({ ok }: { ok: string }) {
  const lenis = useScrollStore((state) => state.lenis)
  const flyRef = useRef<HTMLParagraphElement>(null)
  const inkRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const fly = flyRef.current
    const ink = inkRef.current
    const track = document.querySelector<HTMLElement>('.ag-r1__track')
    const pin = track?.querySelector<HTMLElement>('.ag-r1__pin')
    const from = pin?.querySelector<HTMLElement>('.ag-ok p')
    // its note stays with the run; on phones it stands under the word and would pass through it
    const note = pin?.querySelector<HTMLElement>('.ag-ok i')
    const r2 = document.querySelector<HTMLElement>('.ag-r2')
    const list = r2?.querySelector<HTMLOListElement>('.ag-path ol')
    const okLi = list?.querySelector<HTMLElement>('li[data-ok]')
    const to = okLi?.querySelector<HTMLElement>('.ag-path__w')
    // the path stands on the screen while it is written (owner, 2026-12-01: on a fast scroll the
    // section's foot came up while the caret was still writing rows above it): the stage sticks,
    // the track is the scroll it takes, and each Enter pushes the list up one row, as a terminal does
    const pTrack = list?.closest<HTMLElement>('.ag-path__track')
    const stage = list?.closest<HTMLElement>('.ag-path__stage')
    if (
      !fly ||
      !ink ||
      !track ||
      !pin ||
      !from ||
      !r2 ||
      !list ||
      !okLi ||
      !to ||
      !pTrack ||
      !stage
    )
      return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // touch screens (touch.ts): nothing travels over the page. Rule 1's "done" stays in the run
    // and rule 2's paper rises over it; the path's last line waits empty under the caret, and the
    // path is written in its stage, which sticks to the screen as on computers
    const touch = touchScreen()
    const win = fly.closest<HTMLElement>('.ag-okwin')
    if (touch && win) win.hidden = true
    const rows = Array.from(list.children) as HTMLElement[]
    const okAt = rows.indexOf(okLi)
    const steps = rows.filter((li) => li !== okLi)
    const letters = Array.from(okLi.querySelectorAll<HTMLElement>('.ag-ok__l'))
    // the same word while it travels: erased there, so it reaches the path as an empty line
    // On touch screens the word travels as two copies, the run's green one above rule 2's paper
    // edge and the ink one below it, each in a window whose edge is the paper's, moved by the browser
    // on its scroll (a split written by a script trailed the iPhone's scroll and shook)
    const flies = [fly, ink]
    const wins = flies.map((f) => f.closest<HTMLElement>('.ag-okwin')!)
    const ins = flies.map((f) => f.parentElement!)
    const flyLetters = flies.map((f) => Array.from(f.querySelectorAll<HTMLElement>('.ag-okfly__l')))
    const flyCur = fly.querySelector<HTMLElement>('.ag-okfly__cur')
    // the caret's state is the same on the travelling word and on the path's line
    const mark = (name: string, on: boolean) => {
      okLi.toggleAttribute(name, on)
      flies.forEach((f) => f.toggleAttribute(name, on))
    }
    const swapped = swaps()
    let thread = false
    const n = steps.length

    // a share of the page's base wheel speed (wheel-speed.ts), so letting go returns to the base
    const setWheel = (v: number) => {
      if (lenis) setWheelFactor(lenis, v)
    }

    // the caret line's last written offset (cleared whenever the layout is measured again)
    let lastPos = -1
    let A = { x: 0, fs: 1, lh: 1 }
    let B = { ...A }
    // the hold line: where the top of "done" stands on the screen while the order is printed
    let H = 0
    let r2Y = 0
    let start = 0
    let end = 1
    // the pinned stretch: one stride of scroll per step
    let stride = 1
    let pinStart = 0
    // each row's top, and the bottom of the last one, in page coordinates
    let tops: number[] = []
    // from the top of "done"'s row to the top of its word
    let wordIn = 0
    const px = (el: Element, prop: string) =>
      parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0

    const measure = () => {
      const vh = screenH()
      const sy = window.scrollY
      // rule 2 may be held under rule 3's desk (files-title.tsx): measure it where it is in the page
      const held = [r2.style.position, r2.style.top]
      r2.style.position = ''
      r2.style.top = ''
      okLi.style.transform = ''
      list.style.transform = ''
      stage.style.position = 'static'
      stage.style.top = ''
      pTrack.style.height = ''
      pTrack.style.marginBottom = ''
      lastPos = -1
      const fr = from.getBoundingClientRect()
      const tr = to.getBoundingClientRect()
      A = { x: fr.left, fs: px(from, 'font-size'), lh: px(from, 'line-height') }
      B = { x: tr.left, fs: px(to, 'font-size'), lh: px(to, 'line-height') }
      const trackY = track.getBoundingClientRect().top + sy
      const release = trackY + track.offsetHeight - vh
      const inPin = fr.top - pin.getBoundingClientRect().top
      const sticky = getComputedStyle(pin).position === 'sticky'
      if (sticky) {
        // the moment the run lets go, its note goes and "done" starts to move. At that moment the
        // ink under the word, down to rule 2's paper, is as tall as the ink above it, up to my
        // paper (owner, 2026-12-01: the ink under it was much taller). The word's ink is measured
        // from the font, not its line box; the paper's overlap with the run is set to match
        const ink = glyphs(from)
        const me = pin.querySelector<HTMLElement>('.ag-me')
        const was = me?.style.transform ?? ''
        if (me) me.style.transform = 'none'
        const pinTop = pin.getBoundingClientRect().top
        const meBottom = me ? me.getBoundingClientRect().bottom - pinTop : inPin
        if (me) me.style.transform = was
        const top = inPin + ink.top
        // (on phones the note stands under the word: the paper slides over it, as text slides under
        // the command line at the top, and the gap under the word is still the one above it)
        const bottom = inPin + ink.bottom
        const gap = Math.max(0, top - meBottom)
        // where the pinned screen stands on the screen when the run lets go (its foot on the track's)
        const pinAt = vh - pin.offsetHeight
        r2.style.marginTop = `${Math.min(0, pinAt + bottom + gap - vh).toFixed(1)}px`
      } else {
        r2.style.marginTop = ''
      }
      r2Y = r2.getBoundingClientRect().top + sy
      if (sticky) {
        start = release
        H = inPin
      } else {
        start = trackY + inPin - vh * 0.45
        H = vh * 0.45
      }
      const listY = list.getBoundingClientRect().top + sy
      tops = rows.map((li) => listY + li.offsetTop)
      tops.push(listY + okLi.offsetTop + okLi.offsetHeight)
      wordIn = tr.top + sy - tops[okAt]
      // "done" lands on the first row when that row's word reaches the hold line
      end = Math.max(start + vh * 0.25, tops[0] + wordIn - H)
      // from there the stage stands with the caret's line on the hold line; the page under it
      // waits for the path (the list moves up instead, see paint)
      const stageY = stage.getBoundingClientRect().top + sy
      const rowH = tops[1] - tops[0]
      stride = Math.max(rowH * 1.5, vh * 0.28)
      pinStart = tops[0] + wordIn - H
      stage.style.position = 'sticky'
      stage.style.top = `${(H - wordIn - (tops[0] - stageY)).toFixed(1)}px`
      pTrack.style.height = `${(stage.offsetHeight + (n + 1) * stride + vh * 0.12).toFixed(1)}px`
      // the list ends pushed up by the rows above "done": the text under it follows straight on
      pTrack.style.marginBottom = `${(tops[0] - tops[okAt]).toFixed(1)}px`
      r2.style.position = held[0]
      r2.style.top = held[1]

      // touch screens: the browser makes the swaps (run's word -> travelling word -> path's line)
      // and moves the paper's edge through the travelling word (scroll-swap.ts)
      const quiet = note ? [from, okLi, note] : [from, okLi]
      swapped.clear(...flies, ...quiet)
      ins.forEach((el) => el.style.removeProperty('transform'))
      thread = !touch && onScrollThread()
      wins.forEach((w) => w.toggleAttribute('data-thread', thread))
      wins[1].hidden = !thread
      if (thread) {
        quiet.forEach((el) => (el.style.visibility = ''))
        const WH = vh * 3
        const e0 = r2Y - start
        const e1 = r2Y - end
        const move = (el: HTMLElement, a: number, b: number) =>
          swapped.add(
            onScroll(
              el,
              [
                { transform: `translateY(${a.toFixed(1)}px)` },
                { transform: `translateY(${b.toFixed(1)}px)` },
              ],
              start,
              end,
              'both'
            )
          )
        // the green window ends at the edge, the ink window starts there; each holds its word still
        move(wins[0], e0 - WH, e1 - WH)
        move(ins[0], WH - e0, WH - e1)
        move(wins[1], e0, e1)
        move(ins[1], -e0, -e1)
        wins.forEach((w) => w.style.setProperty('--wh', `${WH.toFixed(1)}px`))
        flies.forEach((f) => swapped.add(shownWithin(f, start, end)))
        swapped.add(hiddenWithin(from, start, 1e7))
        if (note) swapped.add(hiddenWithin(note, start, 1e7))
        swapped.add(hiddenWithin(okLi, 0, end))
      }
    }

    // One caret writes the whole line of work, as a tape of keys: it erases the agent's "done" (L
    // keys), types each step's word and presses Enter, and at the end types "done" again. `at` is
    // how far along the tape the caret is. The scroll moves it key by key, so it goes as fast as
    // the reader scrolls and back when they scroll back (owner, 2026-12-02: typing on its own clock
    // was frustrating, it did not speed up with the scroll); the wheel is braked while it writes,
    // so it reads as typing, not as a jump
    const L = letters.length
    const stepLetters = steps.map((li) =>
      Array.from(li.querySelectorAll<HTMLElement>('.ag-path__l'))
    )
    const stepWords = steps.map((li) => li.querySelector<HTMLElement>('.ag-path__w'))
    const okCur = okLi.querySelector<HTMLElement>('.ag-ok__cur')
    // where each step's keys start on the tape, and where the last "done" starts
    const starts: number[] = []
    let o = L
    stepLetters.forEach((ls) => {
      starts.push(o)
      o += ls.length + 1
    })
    const finalAt = o
    const E = finalAt + L
    let at = 0
    let first = true
    let idle = 0

    // what the tape looks like at a point: the travelling word, the steps, the caret's line
    const paint = () => {
      const erased = Math.min(at, L)
      flyLetters.forEach((ls) => ls.forEach((l, i) => l.toggleAttribute('hidden', i >= L - erased)))
      const okShown = at <= L ? L - at : at >= finalAt ? at - finalAt : 0
      letters.forEach((l, i) => l.toggleAttribute('hidden', i >= okShown))
      let entered = 0
      let typingRow = -1
      stepLetters.forEach((ls, i) => {
        const typed = Math.max(0, Math.min(at - starts[i], ls.length))
        ls.forEach((l, j) => l.toggleAttribute('data-off', j >= typed))
        const done = at >= starts[i] + ls.length + 1
        if (done) entered = i + 1
        else if (typed > 0) typingRow = i
        steps[i].toggleAttribute('data-on', typed > 0)
        steps[i].toggleAttribute('data-full', done)
      })
      const now = typingRow >= 0 ? typingRow : entered - 1
      steps.forEach((li, i) => li.toggleAttribute('data-now', i === now))
      list.style.setProperty('--underline', entered >= n ? '1' : '0')
      // the caret's line is the row after the last entered step; while a word is typed there the
      // caret stands after its last letter
      const pos = entered >= n ? tops[okAt] : tops[entered]
      if (pos !== lastPos) {
        okLi.style.transform = `translateY(${(pos - tops[okAt]).toFixed(1)}px)`
        // each Enter pushes the written rows up one: the caret's line stays on the hold line
        list.style.transform = `translateY(${(tops[0] - pos).toFixed(1)}px)`
        lastPos = pos
      }
      let cx = 0
      if (typingRow >= 0 && okCur) {
        const ls = stepLetters[typingRow]
        const typed = Math.min(at - starts[typingRow], ls.length)
        const w = stepWords[typingRow]
        if (typed > 0 && w)
          cx = ls[typed - 1].getBoundingClientRect().right - w.getBoundingClientRect().left
      }
      okLi.style.setProperty('--cx', `${cx.toFixed(1)}px`)
    }

    // where along the tape the scroll puts the caret. Within each step's stride: a beat, the word
    // over most of it, then Enter; after the last step "done" is typed, and a beat later it is green
    const tapeAt = (t: number, y: number) => {
      if (t <= 0) return 0
      if (t < 1) return L * span(t, 0.1, 0.8)
      const r = (y - pinStart) / stride
      if (r < 0) return L
      if (r >= n) return finalAt + L * span(r - n, 0.12, 0.7)
      const i = Math.floor(r)
      const f = r - i
      return starts[i] + stepLetters[i].length * span(f, 0.14, 0.78) + (f >= 0.9 ? 1 : 0)
    }

    // the caret blinks once the keys stop falling
    const settle = () => {
      idle = 0
      mark('data-idle', true)
    }

    let wheelFly = 1
    let raf = 0
    let last = -1
    let braking = false
    const write = () => {
      raf = 0
      const y = window.scrollY
      if (Math.abs(y - last) < 0.25) return
      last = y
      const t = clamp01((y - start) / (end - start))
      const flying = t > 0 && t < 1
      const onPath = t >= 1
      // (on touch screens the browser shows and hides them; the travelling word is drawn a little
      // before and after its stretch, ready for the frame the scroll reaches it)
      const lead = thread ? screenH() * 0.5 : 0
      const near = touch ? false : thread ? y > start - lead && y < end + lead : flying
      if (!thread && !touch) {
        from.style.visibility = t > 0 ? 'hidden' : ''
        if (note) note.style.visibility = t > 0 ? 'hidden' : ''
        okLi.style.visibility = onPath ? '' : 'hidden'
      }
      flies.forEach((f) => f.toggleAttribute('hidden', touch || !near))
      wheelFly = flying ? 1 - 0.3 * Math.sin(Math.PI * t) : 1

      if (near) {
        // the paper's edge crosses the word (a hard line); then it takes the path's size, its top
        // held where it stood
        const z = glide(span(t, 0.35, 1))
        for (const f of flies) {
          const s = f.style
          s.transform = `translate(${lerp(A.x, B.x, z).toFixed(1)}px, ${H.toFixed(1)}px)`
          s.fontSize = `${lerp(A.fs, B.fs, z).toFixed(2)}px`
          s.lineHeight = `${lerp(A.lh, B.lh, z).toFixed(2)}px`
        }
        fly.style.setProperty('--cut', `${(r2Y - y - H).toFixed(1)}px`)
        if (flyCur) fly.style.setProperty('--cy', `${flyCur.offsetTop.toFixed(1)}px`)
      }

      // the caret goes where the scroll puts it; a scroll resting a hair short of a key (a
      // trackpad's drift) never takes the key back and types it again
      // (on touch screens the agent's "done" is not carried over: the tape starts after its erasing)
      const pos = touch ? Math.max(L, tapeAt(t, y)) : tapeAt(t, y)
      let next = Math.floor(pos + 0.001)
      if (next === at - 1 && pos > at - 0.6) next = at
      const r = (y - pinStart) / stride
      const done = next >= E && r >= n + 0.85
      const writing = t > 0 && !done
      // the wheel is heavy while the line is being written (touch scrolls natively)
      const brake = writing && onPath ? 0.45 : 1
      if (flying || braking || brake < 1) setWheel(Math.min(wheelFly, brake))
      braking = flying || brake < 1
      if (next !== at) {
        at = next
        paint()
        if (!first) {
          mark('data-idle', false)
          clearTimeout(idle)
          idle = window.setTimeout(settle, 420)
        }
      }
      mark('data-done', done)
      mark('data-cur', writing)
      if (first) {
        // arriving here from a reload or a jump: the line simply is in its state
        mark('data-idle', true)
        first = false
        paint()
      }
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write)
    }
    const remeasure = () => {
      const was = from.style.visibility
      from.style.visibility = ''
      measure()
      from.style.visibility = was
      last = -1
      write()
      paint()
    }
    // only a real change of the page's size measures again
    let sized = ''
    const resized = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect
      const now = r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ''
      if (now === sized) return
      sized = now
      remeasure()
    })

    list.setAttribute('data-b', '')
    measure()
    write()
    void document.fonts.ready.then(remeasure)
    window.addEventListener('scroll', schedule, { passive: true })
    const unResize = onResize(remeasure)
    resized.observe(document.body)
    return () => {
      resized.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      unResize()
      clearTimeout(idle)
      swapped.clear(...flies, from, okLi, ...(note ? [note] : []))
      wins.forEach((w) => w.removeAttribute('data-thread'))
      wins[1].hidden = true
      if (win) win.hidden = false
      list.style.transform = ''
      stage.style.position = ''
      stage.style.top = ''
      pTrack.style.height = ''
      pTrack.style.marginBottom = ''
      from.style.visibility = ''
      if (note) note.style.visibility = ''
      okLi.style.visibility = ''
      okLi.style.transform = ''
      list.removeAttribute('data-b')
      list.style.removeProperty('--underline')
      flyLetters.flat().forEach((l) => l.removeAttribute('hidden'))
      letters.forEach((l) => l.removeAttribute('hidden'))
      stepLetters.flat().forEach((l) => l.removeAttribute('data-off'))
      okLi.style.removeProperty('--cx')
      mark('data-cur', false)
      mark('data-idle', false)
      mark('data-done', false)
      r2.style.marginTop = ''
      steps.forEach((li) => {
        li.removeAttribute('data-on')
        li.removeAttribute('data-now')
        li.removeAttribute('data-full')
      })
      flies.forEach((f) => f.setAttribute('hidden', ''))
      if (braking) setWheel(1)
    }
  }, [lenis])

  const word = (
    <>
      {Array.from(ok).map((c, i) => (
        <span key={i} className="ag-okfly__l">
          {c}
        </span>
      ))}
      <b className="ag-okfly__cur" />
    </>
  )
  return (
    <>
      <div className="ag-okwin" aria-hidden="true">
        <div className="ag-okwin__in">
          <p ref={flyRef} className="ag-okfly" hidden>
            {word}
          </p>
        </div>
      </div>
      <div className="ag-okwin ag-okwin--ink" aria-hidden="true" hidden>
        <div className="ag-okwin__in">
          <p ref={inkRef} className="ag-okfly" hidden>
            {word}
          </p>
        </div>
      </div>
    </>
  )
}
