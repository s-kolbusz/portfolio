'use client'

import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'

import { screenH } from './screen'
import {
  afterOpening,
  animSet,
  onLayout,
  onScrollPx,
  onView,
  pageTop,
  scrollAt,
  shownBetween,
  touchMotion,
  touchScreen,
} from './touch'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) =>
  to <= from ? (t >= to ? 1 : 0) : clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
/** an element's left on the page as laid out (transforms left out) */
const pageLeft = (el: HTMLElement) => {
  let x = 0
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
    x += e.offsetLeft
  return x
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rgba = (s: string) => {
  const m = s.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1]
  return [m[0], m[1], m[2], m[3] ?? 1]
}
const mix = (a: number[], b: number[], t: number) =>
  `rgba(${a
    .map((v, i) => lerp(v, b[i], t))
    .map((v, i) => (i < 3 ? Math.round(v) : v.toFixed(3)))
    .join(', ')})`

/** the scroll it takes to type the end of the line, the pause after it, and the board's laying */
const TYPE = 0.3
const GAP = 0.1
const BUILD = 0.9
const AFTER = 0.15
/** phones: the line's way down into its place, and the typing of its end, as the page moves on */
const PHONE_LAND = 0.14
const PHONE_TYPE = 0.24
const BR = 'ag-carry__br'

/** where the board is laid on touch screens: --p runs while a line at this share of the screen
 * sweeps over it (agents.css [data-sdt]) */
const BOARD_AT = 0.85
/** where rule 6's first line takes the sentence over from the document on touch screens: its top at
 * this share of the screen, right before its end starts to be typed (0.82) */
const HAND_AT = 0.84

/**
 * Touch screens (touch.ts): the end of rule 6's first line ("; ideas have a separate place") is typed
 * as the line goes up the screen; the board is laid by its own view of the scroll (--p in CSS), and
 * its stamps land once its tasks are on it. Returns the cleanup.
 */
/** phones on touch: the sentence's way from the document into rule 6, in page scroll px (main effect) */
type Flight = {
  from: number
  to: number
  typed: number
  y: number
  x: number
  scale: number
  /** the document line's colour and weight, and rule 6's */
  c0: string
  c1: string
  w0: number
  w1: number
}

function boardOnTouch(
  source: HTMLElement,
  target: HTMLElement,
  letters: HTMLElement[],
  board: HTMLElement,
  panel: HTMLElement,
  flight: () => Flight | null
) {
  const set = animSet()
  const tags = Array.from(board.querySelectorAll<HTMLElement>('.ag-tag'))
  const build = () => {
    if (set.dead) return
    set.clear()
    // the sentence is in one place at a time, as on computers, where it is lifted out of the
    // document and lands as rule 6's first line: here it stays the document's until rule 6's line
    // has come up to where its end is typed, and from there it is rule 6's and gone from the
    // document (owner's phone, 2026-12-03: both stood on one screen, the same sentence twice).
    // A cut at one scroll position, both ways; each keeps its room, so nothing around it moves
    const fly = flight()
    const hand = fly ? fly.from : scrollAt(target, HAND_AT)
    const cut = (el: HTMLElement, a: string, b: string) =>
      set.add(
        onScrollPx(el, [{ visibility: a }, { visibility: a }, { visibility: b }], hand, hand + 1)
      )
    cut(source, 'visible', 'hidden')
    cut(target, 'hidden', 'visible')
    if (fly) {
      // phones (owner's phone, 2026-12-04: the sentence swapped places without moving, "no idea at
      // all"): as on computers it is one sentence that travels. Where the document lets go, rule 6's
      // line takes the document line's place and goes down into its own on a short stretch of the
      // scroll, then its end is typed. It is the real line, moved by the page's scroll in the browser
      // (no copy fixed to the screen, so nothing trembles). It must pass over the document's head,
      // so from there Linear's half is no longer laid over rule 6
      const at = pageTop(target)
      const left = pageLeft(target)
      const dy = fly.y - at
      const dx = fly.x - left
      const k = fly.scale.toFixed(4)
      set.add(
        onScrollPx(
          target,
          [
            {
              offset: 0,
              transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k})`,
              transformOrigin: '0 0',
              easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
            },
            { offset: 1, transform: 'none', transformOrigin: '0 0' },
          ],
          fly.from,
          fly.to
        )
      )
      // its colour and weight turn from the document's to rule 6's on the way, as on computers
      // (the document's line is heavier, and fits the same breaks, so nothing rewraps)
      set.add(
        onScrollPx(
          target,
          [
            { color: fly.c0, fontWeight: String(fly.w0) },
            { color: fly.c1, fontWeight: String(fly.w1) },
          ],
          fly.from,
          fly.to
        )
      )
      set.add(onScrollPx(panel, [{ zIndex: 3 }, { zIndex: 3 }, { zIndex: 0 }], hand, hand + 1))
      letters.forEach((l, j) =>
        set.add(onScrollPx(l, shownBetween((j + 1) / letters.length), fly.to, fly.typed))
      )
    } else {
      letters.forEach((l, j) =>
        set.add(onView(l, shownBetween((j + 1) / letters.length), target, 0.82, 0.56))
      )
    }
    // the stamps: once --p is past 0.8, one hit and no bounce (agents.css ag-stamp)
    const vh = screenH()
    const at = BOARD_AT - (0.8 * board.offsetHeight) / vh
    tags.forEach((tag, i) => {
      const turn = tag.classList.contains('ag-tag--k') ? -3 : 5
      const from = at - i * 0.03
      set.add(
        onView(
          tag,
          [
            { offset: 0, opacity: 0, transform: `scale(1.15) rotate(${turn}deg)` },
            { offset: 0.7, opacity: 1 },
            { offset: 1, opacity: 1, transform: `rotate(${turn}deg)` },
          ],
          board,
          from,
          from - 0.03
        )
      )
    })
  }
  board.setAttribute('data-sdt', '')
  board.style.setProperty('--at', String(BOARD_AT))
  // the board's --p (agents.css [data-sdt]) as page scroll positions: while a line at BOARD_AT of the
  // screen sweeps over it
  const place = () => {
    const a = scrollAt(board, BOARD_AT)
    board.style.setProperty('--sdt-a', `${a.toFixed(1)}px`)
    board.style.setProperty('--sdt-b', `${(a + board.offsetHeight).toFixed(1)}px`)
  }
  const wait = afterOpening(build)
  const again = () => {
    place()
    wait.build()
  }
  again()
  void document.fonts.ready.then(again)
  const unResize = onResize(again)
  const unLayout = onLayout(again)
  return {
    again,
    /** drops the animations, so the layout and the line's own look can be measured */
    drop: () => set.clear(),
    end: () => {
      unResize()
      unLayout()
      wait.cancel()
      set.end()
      board.removeAttribute('data-sdt')
      board.style.removeProperty('--at')
      board.style.removeProperty('--sdt-a')
      board.style.removeProperty('--sdt-b')
    },
  }
}

/**
 * Handoff 5 -> 6. The tool that passed the read test stays on the screen while the one that passed
 * the measurement is told: Linear's document is held in its half (on phones, folded to its head by
 * the measurement coming up under it) while the foot of rule 5 ("1 2 3 trail") passes beside it.
 * Then rule 6 comes up under it as the same ink and widens to the full screen; the document's first
 * line ("only what is decided and has a next step goes on the work board") is lifted out of it and
 * goes into rule 6 as its first line, while the rest of the document lets go and leaves. Rule 6
 * stands (its top is pinned) while a caret types the line's end ("; ideas have a separate place"),
 * and only then is the board laid. Everything follows the scroll both ways.
 */
export function LinearToBoard({ children }: { children: ReactNode }) {
  const lineRef = useRef<HTMLParagraphElement>(null)
  const brakeRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const line = lineRef.current
    const brake = brakeRef.current
    const panel = document.querySelector<HTMLElement>('.ag-split__linear')
    const room = panel?.querySelector<HTMLElement>('.ag-split__room')
    const doc = room?.querySelector<HTMLElement>('.ag-split__doc')
    const source = doc?.querySelector<HTMLElement>('p.ag-line')
    const foot = document.querySelector<HTMLElement>('.ag-r5__foot')
    const r6 = document.querySelector<HTMLElement>('.ag-r6')
    const track = r6?.querySelector<HTMLElement>('.ag-r6__track')
    const top = track?.querySelector<HTMLElement>('.ag-r6__top')
    const target = top?.querySelector<HTMLElement>('.ag-r6__p1')
    const board = top?.querySelector<HTMLElement>('.ag-board')
    const dot = line?.querySelector<HTMLElement>('.ag-carry__dot')
    const caret = line?.querySelector<HTMLElement>('i')
    if (!line || !brake || !panel || !room || !doc || !source || !foot || !r6 || !track) return
    if (!top || !target || !board || !dot || !caret) return
    const letters = Array.from(target.querySelectorAll<HTMLElement>('.ag-tail__l'))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // touch screens (touch.ts): the document is held as on computers, but its line is not carried
    // over the page (a copy fixed over it): it stays in the document, rule 6's line types its own
    // end and the board is laid, each on its own view of the scroll; rule 6 does not stand
    const touch = touchScreen()
    // phones on touch: the sentence's way down, from the measured layout (null until measured)
    let flight: Flight | null = null
    const onTouch =
      touch && touchMotion()
        ? boardOnTouch(source, target, letters, board, panel, () => flight)
        : undefined
    const cap = doc.querySelector<HTMLElement>('.ag-split__cap')
    let stuckAt = Infinity

    const px = (el: Element, prop: string) =>
      parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0
    const docY = (el: Element) => el.getBoundingClientRect().top + window.scrollY
    type Look = { fs: number; lh: number; wt: number; c: number[] }
    const look = (el: HTMLElement): Look => ({
      fs: px(el, 'font-size'),
      lh: px(el, 'line-height'),
      wt: px(el, 'font-weight'),
      c: rgba(getComputedStyle(el).color),
    })

    // the line keeps one set of lines from the document to rule 6: the document's line is broken
    // where rule 6's paragraph breaks its first line, so it moves and shrinks without rewrapping
    // only the text this script split is joined again (the copy's text belongs to React)
    const unbreak = (el: HTMLElement) => {
      el.querySelectorAll(`br.${BR}`).forEach((br) => {
        const a = br.previousSibling
        const b = br.nextSibling
        br.remove()
        if (a instanceof Text && b instanceof Text) {
          a.appendData(b.data)
          b.remove()
        }
      })
    }
    const texts = (el: HTMLElement) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const out: Text[] = []
      for (let n = walk.nextNode(); n; n = walk.nextNode()) out.push(n as Text)
      return out
    }
    const breakAt = (el: HTMLElement, k: number) => {
      let n = 0
      for (const t of texts(el)) {
        if (n + t.length > k) {
          const br = document.createElement('br')
          br.className = BR
          t.splitText(k - n).before(br)
          return
        }
        n += t.length
      }
    }
    /** where the second line of an element's text starts, counted in characters */
    const secondLine = (el: HTMLElement) => {
      const range = document.createRange()
      let n = 0
      let first = NaN
      for (const t of texts(el)) {
        for (let i = 0; i < t.length; i++) {
          range.setStart(t, i)
          range.setEnd(t, i + 1)
          const r = range.getClientRects()[0]
          if (!r || !r.width) continue
          if (Number.isNaN(first)) first = r.top
          else if (r.top > first + 2) return n + i
        }
        n += t.length
      }
      return -1
    }

    let A: Look = look(source)
    let B: Look = look(target)
    let vh = 0
    let wide = false
    let barSeen = false
    let stick = 0
    let head = 0
    let docH = 0
    let roomRest = 0
    let footY = 0
    let r6Top = 0
    let F0 = 0
    let REL = 0
    let S3 = 0
    let S4 = 0
    let B0 = 0
    let B1 = 0
    const clear = () => {
      track.style.height = ''
      top.style.position = ''
      top.style.top = ''
      doc.style.position = ''
      doc.style.top = ''
      doc.style.clipPath = ''
      room.style.height = ''
      room.style.marginBottom = ''
      unbreak(source)
      unbreak(line)
      line.style.whiteSpace = ''
      line.style.width = ''
    }
    const measure = () => {
      clear()
      // touch: rule 6's line is measured as it rests, not as its flight has it (colour, weight)
      onTouch?.drop()
      vh = screenH()
      wide = window.innerWidth > 700
      // the half as it rests (4 -> 5 may be moving it)
      const moved = panel.style.transform
      panel.style.transform = 'none'
      const k = secondLine(target)
      const broken = k > 0 && k < (source.textContent ?? '').length
      if (broken) {
        breakAt(source, k)
        breakAt(line, k)
      }
      // where rule 6 holds the whole sentence on one line, the copy wraps as the document does
      line.style.whiteSpace = broken ? '' : 'normal'
      line.style.width = broken ? '' : `${source.offsetWidth}px`
      A = look(source)
      B = look(target)
      // the site bar may mount after this page and slide in: looked up by layout, again once it exists
      const bar = document.querySelector<HTMLElement>('.site-bar')
      barSeen = !!bar
      const under = Math.round(
        (bar ? bar.offsetTop + bar.offsetHeight : 0) + Math.max(14, vh * 0.025)
      )

      // the document is held with its foot at the screen's foot (under the bar if it is taller);
      // on phones right under the bar, folded to its head: the title, the tab and the first line
      docH = doc.offsetHeight
      // the room as it rests, and what comes after it: on phones the document's negative bottom margin
      // collapses through the room and pulls rule 6 up, which a room of a set height no longer lets
      // it do. The hold keeps the same total, or rule 6 and every timing measured here end up lower
      // than measured (110 px: the line was lifted early and crossed the paper)
      roomRest = room.offsetHeight + Math.min(0, px(doc, 'margin-bottom'))
      const docTop = docY(doc)
      // phones: in layout, not as drawn. The document's lines rise into place as they are written
      // (translateY), and a rect taken before that put the head's edge 16 px into the next line, so
      // its top showed over the measurement's text. Wide screens keep their approved timing
      const inDoc = (el: HTMLElement) =>
        !wide && el.offsetParent === doc ? el.offsetTop : docY(el) - docTop
      const l1 = inDoc(source)
      stick = wide ? Math.max(under, Math.round(vh - px(panel, 'padding-bottom') - docH)) : under
      // the head ends right above the next line, so no sliver of it is left under the first
      const next = source.nextElementSibling
      head = next instanceof HTMLElement ? inDoc(next) - 2 : l1 + source.offsetHeight + 16
      footY = docY(foot)
      // (touch screens: from here on the document stands under the bar, and the ink above it up to
      // the screen's top is its own, so nothing of the page behind shows over it)
      stuckAt = docTop - stick
      cap?.style.setProperty('--cap', `${stick}px`)

      // rule 6 stands with its top block in the middle of the screen when it fits there
      r6Top = docY(r6)
      const tTop = docY(target)
      const topY = docY(top)
      const middle = Math.round((vh - top.offsetHeight) / 2)
      const fits = wide && middle > under
      const holdY = (fits ? middle : under) + (tTop - topY)
      S3 = tTop - holdY
      // the line is lifted out once rule 6's ink is under it (desktop: up past it, so the line goes
      // left over ink; phones: up to the document's head); the rest of the document then lets go
      F0 = wide ? r6Top - (stick + l1 - 40) : r6Top - (stick + head)
      F0 = Math.min(F0, S3 - 80)
      REL = wide ? F0 + (S3 - F0) * 0.45 : F0
      // touch screens, wide: rule 6 does not stand and its line is not lifted, so the document lets
      // go as rule 6 comes up at the screen's foot and leaves on top of it; held longer, rule 6's
      // board rose under the document (iPad, 2026-12-03)
      if (wide && touch) REL = Math.max(stuckAt, r6Top - vh)
      // phones: rule 6 does not stand. A screen that stood while one line was typed was a screen of
      // empty ink (owner's phone review, 2026-12-03); the line goes down into its place on a short
      // stretch, its end is typed while the page moves on, and the paragraphs and the board follow
      if (!wide) {
        S3 = F0 + vh * PHONE_LAND
        S4 = S3 + vh * PHONE_TYPE
      } else S4 = S3 + vh * TYPE
      // the board is laid on the screen that stands, once the document is gone from it; on phones
      // as it comes up from the screen's foot, never before the line has landed
      const gone = REL + stick + docH
      B0 = wide ? Math.max(S4 + vh * GAP, gone) : Math.max(S3, docY(board) - vh * 0.95)
      B1 = B0 + (fits ? vh * BUILD : board.offsetHeight * 0.9)
      const stand = (fits ? B1 + vh * AFTER : S4 + vh * GAP) - S3

      // the room reaches past the half without making it (or this rule) any taller; on phones the
      // document's ink reaches past its margin box (negative margins), which the hold keeps inside
      const roomH = Math.max(
        docH,
        REL + stick + docH - docY(room) + px(doc, 'margin-bottom') - px(doc, 'margin-top')
      )
      panel.style.transform = moved
      room.style.height = `${roomH}px`
      room.style.marginBottom = `${roomRest - roomH}px`
      doc.style.position = 'sticky'
      doc.style.top = `${stick}px`
      if (wide && !touch) {
        track.style.height = `${top.offsetHeight + stand}px`
        top.style.position = 'sticky'
        top.style.top = `${holdY - (tTop - topY)}px`
      }
      // the wheel is a little heavier from the lift until the line is typed
      const base = brake.offsetParent?.getBoundingClientRect().top ?? -window.scrollY
      brake.style.top = `${F0 - vh * 0.1 - (base + window.scrollY)}px`
      brake.style.height = `${S4 - F0 + vh * 0.1}px`
      // phones on touch: the document lets go at F0, so from there its line stands still on the
      // page, at the held document's line
      flight =
        touch && !wide
          ? {
              from: F0,
              to: S3,
              typed: S4,
              y: F0 + stick + l1,
              x: pageLeft(source),
              scale: B.fs > 0 ? A.fs / B.fs : 1,
              c0: mix(A.c, A.c, 0),
              c1: mix(B.c, B.c, 0),
              w0: A.wt,
              w1: B.wt,
            }
          : null
      onTouch?.again()
    }

    let shown = -1
    const type = (k: number) => {
      // a scroll resting a hair short of a key does not take it, and gives one back only well above it
      const want = k * letters.length
      let n = Math.floor(want + 1e-4)
      if (n < shown && want > shown - 0.35) n = shown
      if (n === shown) return
      shown = n
      letters.forEach((l, i) => {
        l.toggleAttribute('data-on', i < n)
        l.toggleAttribute('data-next', i === n)
      })
    }

    let raf = 0
    let last = -1
    const write = () => {
      raf = 0
      if (!barSeen && document.querySelector('.site-bar')) {
        measure()
        last = -1
      }
      const y = Math.round(window.scrollY * 10) / 10
      if (y === last) return
      last = y

      // rule 6's ink comes up as the half the document is on and widens before the line is lifted
      // (touch screens: it is whole, as on phones)
      const widen = wide && !touch ? glide(span(y, r6Top - vh, F0)) : 1
      r6.style.setProperty('--widen', widen.toFixed(4))
      const held = touch && y >= stuckAt
      doc.toggleAttribute('data-held', held)
      // phones: the measurement comes up over the held document until only its head is left
      if (!wide) {
        const docTop = doc.getBoundingClientRect().top
        const cut = docH - Math.min(docH, Math.max(head, footY - y - docTop))
        const above = held ? -stick : 0
        doc.style.clipPath = cut > 0.5 ? `inset(${above.toFixed(1)}px 0 ${cut.toFixed(1)}px 0)` : ''
      }
      if (touch) return

      const flying = y >= F0 && y < S3
      source.style.opacity = y >= F0 ? '0' : ''
      target.style.opacity = y < S3 ? '0' : ''
      line.hidden = !flying
      if (flying) {
        const a = source.getBoundingClientRect()
        const b = target.getBoundingClientRect()
        const f = glide(span(y, F0, S3))
        // out of the document's column first, so the rest of it can leave without crossing it
        const fx = wide ? glide(span(y, F0, F0 + (S3 - F0) * 0.4)) : f
        const st = line.style
        st.setProperty('--fs', `${lerp(A.fs, B.fs, f).toFixed(2)}px`)
        st.setProperty('--lh', `${lerp(A.lh, B.lh, f).toFixed(2)}px`)
        st.setProperty('--wt', lerp(A.wt, B.wt, f).toFixed(0))
        st.color = mix(A.c, B.c, f)
        st.transform = `translate(${lerp(a.left, b.left, fx).toFixed(1)}px, ${lerp(a.top, b.top, f).toFixed(1)}px)`
        // the caret comes to the line's end just before it lands and takes the full stop
        dot.hidden = y >= S3 - 14
        caret.hidden = y < S3 - 48
      }
      // the end of the line is typed on the screen that stands, then the rest of rule 6 may come
      type(span(y, S3, S4))
      target.toggleAttribute('data-typing', y >= S3 && y < S4)
      // phones: the paragraphs under the line do not wait for it; they are written as they come up, so
      // rule 6's ink is never an empty screen while the line comes down into its place above them
      r6.toggleAttribute('data-wait', wide && y < S4)
      const p = Math.round(span(y, B0, B1) * 1e4) / 1e4
      board.style.setProperty('--p', String(p))
      board.toggleAttribute('data-done', p >= 0.8)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write)
    }
    let dead = false
    const remeasure = () => {
      if (dead) return
      measure()
      last = -1
      write()
    }
    if (!touch) {
      board.setAttribute('data-live', '')
      target.setAttribute('data-live', '')
    }
    // only a real change of the page's size measures again (as ok-to-path.tsx)
    let sized = ''
    const resized = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect
      const now = r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ''
      if (now === sized) return
      sized = now
      remeasure()
    })
    measure()
    write()
    void document.fonts.ready.then(remeasure)
    window.addEventListener('scroll', schedule, { passive: true })
    const unResize = onResize(remeasure)
    resized.observe(document.body)
    return () => {
      dead = true
      onTouch?.end()
      doc.removeAttribute('data-held')
      resized.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      unResize()
      clear()
      source.style.opacity = ''
      target.style.opacity = ''
      line.hidden = true
      r6.style.removeProperty('--widen')
      r6.removeAttribute('data-wait')
      target.removeAttribute('data-typing')
      target.removeAttribute('data-live')
      board.removeAttribute('data-live')
      board.removeAttribute('data-done')
      board.style.removeProperty('--p')
    }
  }, [])

  return (
    <>
      <p ref={lineRef} className="ag-tx ag-carry" aria-hidden="true" hidden>
        {children}
        <i hidden />
      </p>
      <i ref={brakeRef} className="ag-r6__brake" data-scroll-heavy="0.5" data-scroll-range="box" />
    </>
  )
}
