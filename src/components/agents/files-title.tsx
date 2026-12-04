'use client'

import { useEffect } from 'react'

import { onResize } from '@/components/about/stop'
import { useScrollStore } from '@/lib/stores'

import { screenH } from './screen'
import { afterOpening, animSet, onView, touchMotion, touchScreen } from './touch'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}

/** how much later than the first line the last one arrives, as a share of the distance still to go */
const LAG = 0.6
/** where rule 2's text stands (its middle, share of the screen) when the desk's edge reaches it */
const READ_AT = 0.42
/** the title stands this far under the site bar (share of the screen) */
const UNDER_BAR = 0.07
/** how much scroll the rule plays over while its screen stands (share of the screen) */
const SEQ = 0.7
/** what the scroll does while the rule plays, in order (shares of it) */
const OUT = [0, 0.24] as const
const NOTE_IN = [0.2, 0.44] as const
const TEXT = [0.44, 0.62] as const
const WRITE = [0.6, 0.98] as const
/** where the screen cannot stand (phones): the line leaves over this much scroll (share of screen) */
const OUT_FREE = 0.22
/** and then each paragraph is written over this much (share of the screen), the next a bit later */
const TEXT_FREE = 0.2
/** there the title is whole this much lower (share of the screen), so the line leaves and the text
    is written while they are still well on the screen */
const EARLY = 0.4
/** on phones the conversation's lines leave one after another, this far apart */
const STAGGER = 0.18

/**
 * Handoff 2 -> 3 (owner, 2026-12-01/02: the title is what the reader looks at, nothing else may pull
 * the eye while it comes; then: covered, not pushed; no shaking; the section is a full screen; and
 * nothing on its own clock, everything follows the scroll). One thing at a time:
 * 1. rule 2 stops where its text is read (the browser holds it: CSS sticky, so it never shakes) and
 *    rule 3's desk slides over it and covers it;
 * 2. the title's lines come up at different speeds, each later than the one above, so they are read
 *    one by one, and close up into the sentence when the desk has the whole screen;
 * 3. the screen stands, and the scroll takes "not in the conversation" off to the left, brings the
 *    note in from the right (the conversation goes, the file comes), writes the text, then writes
 *    the note (agents.css .ag-r3[data-seq]). Then the page goes on. The rule is at least a screen
 *    taller than where it stands, so the desk always fills the screen.
 *    The screen stands by moving what is seen on it (the title, the text, the note) against the
 *    scroll, painted in the smooth scroll's own frame, from SEQ above its place in the layout down
 *    to it; the rule's top gets SEQ more room for it. Not a sticky pin: note-to-brief.tsx measures
 *    the note's holder from the layout, so that holder never moves, and after the stand everything
 *    is exactly where the layout has it.
 * Where the rule does not fit on the screen (phones) the line leaves with the scroll and then the
 * scroll writes the text. The line holds no room (.ag-r3[data-tight]), so there is no hole
 * under the title. Without scripts or with reduced motion the title simply stands whole.
 */
/**
 * Touch screens (touch.ts): nothing stands. The conversation's line takes no room under the title
 * (data-tight) and leaves it to the left, line after line, as the title goes up the screen; then
 * the text under the title is written in from the top. All of it on the title's own view of the
 * scroll, so it plays back when scrolled up. Returns the cleanup.
 */
function titleOnTouch(
  r2: HTMLElement,
  body: HTMLElement,
  r3: HTMLElement,
  say: HTMLElement,
  words: HTMLElement[],
  texts: HTMLElement[]
) {
  const set = animSet()
  const out = 'cubic-bezier(0.55, 0, 1, 0.45)'
  // rule 2 stops where its text is read and rule 3's desk covers it (the browser holds it:
  // sticky, its top set here, never while scrolling). Layout: set at once, not after the opening
  const place = () => {
    if (set.dead) return
    const vh = screenH()
    r2.style.position = ''
    r2.style.top = ''
    const r3Top = r3.getBoundingClientRect().top
    const b = body.getBoundingClientRect()
    const hold = Math.min(vh, READ_AT * vh + b.height / 2 + (r3Top - b.bottom))
    r2.style.position = 'sticky'
    r2.style.top = `${(hold - r2.offsetHeight).toFixed(1)}px`
  }
  const animate = () => {
    if (set.dead) return
    set.clear()
    // the line's words grouped by the lines the browser broke them into (layout, not drawn)
    const gone = words.filter((w) => w.closest('.ag-r3__gone'))
    const rows = new Map<number, HTMLElement[]>()
    for (const w of gone) {
      const y = Math.round(w.offsetTop)
      const key = [...rows.keys()].find((k) => Math.abs(k - y) < 4) ?? y
      rows.set(key, [...(rows.get(key) ?? []), w])
    }
    const left = say.getBoundingClientRect().left
    ;[...rows]
      .sort((a, b) => a[0] - b[0])
      .forEach(([, els], g) => {
        // far enough to the left that the line's last letter is off the screen
        const away = left + Math.max(...els.map((e) => e.offsetLeft + e.offsetWidth)) + 24
        for (const el of els)
          set.add(
            onView(
              el,
              [
                { transform: 'translateX(0px)', easing: out },
                { transform: `translateX(${(-away).toFixed(1)}px)` },
              ],
              say,
              0.46 - g * 0.05,
              0.26 - g * 0.05
            )
          )
      })
    // wider screens: the note stands beside the title, over where the line was; it comes in from
    // beyond the right edge once the line has left (as on computers)
    const note = r3.querySelector<HTMLElement>('.ag-note')
    if (note && window.innerWidth > 700) {
      const tilt = parseFloat(getComputedStyle(note).getPropertyValue('--tilt')) || 0
      const far = (window.innerWidth * 0.85).toFixed(1)
      set.add(
        onView(
          note,
          [
            {
              transform: `translateX(${far}px) rotate(${tilt}deg)`,
              easing: 'cubic-bezier(0.2, 0, 0, 1)',
            },
            { transform: `translateX(0px) rotate(${tilt}deg)` },
          ],
          say,
          0.3,
          0.12
        )
      )
    }
    texts.forEach((el, i) =>
      set.add(
        onView(
          el,
          [
            { clipPath: 'inset(-0.5em -0.5em calc(100% + 0.5em) -0.5em)' },
            { clipPath: 'inset(-0.5em -0.5em -0.5em -0.5em)' },
          ],
          say,
          0.26 - i * 0.07,
          0.06 - i * 0.07
        )
      )
    )
  }
  r3.setAttribute('data-tight', '')
  const wait = afterOpening(animate)
  const build = () => {
    place()
    wait.build()
  }
  build()
  void document.fonts.ready.then(build)
  const unResize = onResize(build)
  // rule 2's height is set by ok-to-path.tsx when it measures: again a frame later, whenever the
  // page's size really changes
  let sized = ''
  let later = 0
  const resized = new ResizeObserver((entries) => {
    const r = entries[0]?.contentRect
    const now = r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ''
    if (now === sized) return
    sized = now
    cancelAnimationFrame(later)
    later = requestAnimationFrame(build)
  })
  resized.observe(document.body)
  return () => {
    unResize()
    wait.cancel()
    resized.disconnect()
    cancelAnimationFrame(later)
    set.end()
    r2.style.position = ''
    r2.style.top = ''
    r3.removeAttribute('data-tight')
  }
}

export function FilesTitle() {
  const lenis = useScrollStore((state) => state.lenis)

  useEffect(() => {
    const r2 = document.querySelector<HTMLElement>('.ag-r2')
    const body = r2?.querySelector<HTMLElement>('.ag-r2__body')
    const r3 = document.querySelector<HTMLElement>('.ag-r3')
    const say = r3?.querySelector<HTMLElement>('.ag-r3__say')
    const grid = r3?.querySelector<HTMLElement>('.ag-r3__grid')
    const note = r3?.querySelector<HTMLElement>('.ag-note')
    if (!r2 || !body || !r3 || !say || !grid || !note) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const words = Array.from(say.querySelectorAll<HTMLElement>('.ag-r3__w'))
    const texts = Array.from(r3.querySelectorAll<HTMLElement>('.ag-r3__body [data-rv]'))
    if (!words.length) return
    // touch screens: rule 2 is held (sticky) as on computers, but rule 3 does not stand: the
    // conversation's line leaves the title and the text is written on the title's own view (touch.ts)
    if (touchScreen())
      return touchMotion() ? titleOnTouch(r2, body, r3, say, words, texts) : undefined

    type Line = { els: HTMLElement[]; lag: number; gone: number; away: number }
    let lines: Line[] = []
    let goneCount = 1
    let r3Y = 0
    let vh = 1
    // the scroll the rule plays over; 0 where it does not fit on the screen
    let seq = 0
    // where rule 3's top is on the screen when the title is whole, under the site bar
    let stand = 0
    let dead = false
    let raf = 0

    const measure = () => {
      vh = screenH()
      r2.style.position = ''
      r2.style.top = ''
      words.forEach((w) => (w.style.transform = ''))
      // the bar's own place, not where it is drawn now (it may be sliding in or away)
      const header = document.querySelector<HTMLElement>('header')
      const bar = header ? header.offsetTop + header.offsetHeight : 0
      const top = bar + UNDER_BAR * vh
      r3.style.minHeight = ''
      r3.removeAttribute('data-seq')
      r3.style.removeProperty('--seq-len')
      const r3Top = r3.getBoundingClientRect().top
      r3Y = r3Top + window.scrollY
      const sayTop = say.getBoundingClientRect().top - r3Top
      stand = Math.min(0, top - sayTop)
      // does the whole rule fit on the screen once the title stands under the bar?
      const gr = grid.getBoundingClientRect()
      const fits = top + (gr.bottom - r3Top - sayTop) <= vh - 6
      seq = fits ? SEQ * vh : 0
      if (fits) {
        r3.setAttribute('data-seq', '')
        r3.style.setProperty('--seq-len', `${seq.toFixed(1)}px`)
        // the desk fills the screen until the rule has played
        r3.style.minHeight = `${(vh - stand + seq).toFixed(1)}px`
      }
      // rule 2 stops once its text has come up to where it is read: its foot is then the desk's
      // edge's gap away, and the edge reaches it when the text's middle is at READ_AT
      const b = body.getBoundingClientRect()
      const gap = r3Top - b.bottom
      const at = Math.min(vh, READ_AT * vh + b.height / 2 + gap)
      r2.style.position = 'sticky'
      r2.style.top = `${(at - r2.offsetHeight).toFixed(1)}px`
      // the title's lines as the browser broke them at this width
      const rows: { top: number; els: HTMLElement[]; gone: boolean }[] = []
      for (const w of words) {
        // (the conversation's line is out of the flow: its words' offsets are its own)
        const y = Math.round(w.getBoundingClientRect().top)
        let row = rows.find((r) => Math.abs(r.top - y) < 4)
        if (!row) rows.push((row = { top: y, els: [], gone: true }))
        row.els.push(w)
        if (!w.closest('.ag-r3__gone')) row.gone = false
      }
      rows.sort((p, q) => p.top - q.top)
      let g = 0
      lines = rows.map((r, i) => ({
        els: r.els,
        lag: rows.length > 1 ? (LAG * i) / (rows.length - 1) : 0,
        gone: r.gone ? g++ : -1,
        // far enough to the left that the line's last letter is off the screen
        away: r.gone ? Math.max(...r.els.map((e) => e.getBoundingClientRect().right)) + 24 : 0,
      }))
      goneCount = Math.max(1, g)
    }

    const paint = () => {
      if (dead) return
      const t = r3Y - window.scrollY
      // the lines lag by their share of the distance still to go to where the title is whole
      // (where nothing stands the title is whole a little earlier, see EARLY)
      const whole = seq ? stand : stand + EARLY * vh
      const a = Math.min(vh, Math.max(0, t - whole))
      // what is seen stands while the rule plays: SEQ above its place before, at its place after
      const y = seq ? Math.min(seq, Math.max(0, stand - t)) - seq : 0
      let out: number
      if (seq) {
        const h = clamp01((stand - t) / seq)
        out = span(h, OUT[0], OUT[1])
        note.style.setProperty('--note-in', glide(span(h, NOTE_IN[0], NOTE_IN[1])).toFixed(4))
        texts.forEach((el, i) => {
          const from = TEXT[0] + i * 0.05
          const to = from + (TEXT[1] - TEXT[0]) * 0.75
          el.style.setProperty('--text-in', span(h, from, to).toFixed(4))
          el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
        })
        note.style.setProperty('--hold-y', `${y.toFixed(1)}px`)
        // the note comes in with its title; its parts are written as rule 3's --p would write them
        // (agents.css .ag-note__in)
        note.style.setProperty('--p', (0.27 + 0.45 * span(h, WRITE[0], WRITE[1])).toFixed(4))
      } else {
        // (nothing stands here: what a held screen wrote is cleared, e.g. after a resize)
        note.style.removeProperty('--note-in')
        note.style.removeProperty('--hold-y')
        out = clamp01((whole - t) / (vh * OUT_FREE))
        // the text under the title is written by the scroll once the line has left it (nothing is
        // held here: on a phone the browser scrolls by itself and a held thing would shake)
        texts.forEach((el, i) => {
          const from = (OUT_FREE * 0.8 + i * 0.08) * vh
          el.style.transform = ''
          el.style.setProperty(
            '--text-in',
            clamp01((whole - t - from) / (TEXT_FREE * vh)).toFixed(4)
          )
        })
      }
      // the conversation's lines leave to the left, on phones one after another; an ease-in, pulled
      const all = 1 + STAGGER * (goneCount - 1)
      for (const l of lines) {
        let dx = 0
        if (l.gone >= 0) {
          const k = clamp01(out * all - l.gone * STAGGER)
          dx = -l.away * k * k * k
        }
        const tf = `translate3d(${dx.toFixed(1)}px, ${(a * l.lag + y).toFixed(1)}px, 0)`
        l.els.forEach((e) => (e.style.transform = tf))
      }
    }

    const frame = () => {
      raf = 0
      paint()
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const remeasure = () => {
      if (dead) return
      measure()
      paint()
    }
    // rule 2's height is set by ok-to-path.tsx when it measures: measure after it, a frame later,
    // whenever the page's size really changes
    let sized = ''
    let later = 0
    const resized = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect
      const now = r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ''
      if (now === sized) return
      sized = now
      cancelAnimationFrame(later)
      later = requestAnimationFrame(remeasure)
    })

    // the layout this sets changes rule 3's height: a page restored below it keeps its place
    const foot = r3.getBoundingClientRect().bottom
    r3.setAttribute('data-tight', '')
    measure()
    if (foot < 0) {
      const by = r3.getBoundingClientRect().bottom - foot
      if (Math.abs(by) > 0.5) window.scrollTo(0, window.scrollY + by)
    }
    paint()
    void document.fonts.ready.then(remeasure)
    window.addEventListener('scroll', schedule, { passive: true })
    // painted in the same frame as the smooth scroll moves the page, so the lines never lag a frame
    const offLenis = lenis?.on('scroll', paint)
    const unResize = onResize(remeasure)
    resized.observe(document.body)
    return () => {
      dead = true
      resized.disconnect()
      cancelAnimationFrame(later)
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      offLenis?.()
      unResize()
      for (const name of ['data-tight', 'data-seq']) r3.removeAttribute(name)
      r3.style.minHeight = ''
      r3.style.removeProperty('--seq-len')
      note.style.removeProperty('--hold-y')
      note.style.removeProperty('--note-in')
      note.style.removeProperty('--p')
      texts.forEach((el) => {
        el.style.removeProperty('--text-in')
        el.style.transform = ''
      })
      r2.style.position = ''
      r2.style.top = ''
      words.forEach((w) => (w.style.transform = ''))
    }
  }, [lenis])

  return null
}
