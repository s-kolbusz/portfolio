'use client'

import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'

import { screenH } from './screen'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) =>
  to <= from ? (t >= to ? 1 : 0) : clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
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
const BR = 'ag-carry__br'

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
      const docTop = docY(doc)
      const l1 = docY(source) - docTop
      stick = wide ? Math.max(under, Math.round(vh - px(panel, 'padding-bottom') - docH)) : under
      // the head ends right above the next line, so no sliver of it is left under the first
      const next = source.nextElementSibling
      head = next ? docY(next) - docTop - 2 : l1 + source.offsetHeight + 16
      footY = docY(foot)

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
      S4 = S3 + vh * TYPE
      // the board is laid on the screen that stands, once the document is gone from it
      const gone = REL + stick + docH
      B0 = Math.max(S4 + vh * GAP, wide ? gone : 0)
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
      room.style.marginBottom = `${docH - roomH}px`
      doc.style.position = 'sticky'
      doc.style.top = `${stick}px`
      track.style.height = `${top.offsetHeight + stand}px`
      top.style.position = 'sticky'
      top.style.top = `${holdY - (tTop - topY)}px`
      // the wheel is a little heavier from the lift until the line is typed
      const base = brake.offsetParent?.getBoundingClientRect().top ?? -window.scrollY
      brake.style.top = `${F0 - vh * 0.1 - (base + window.scrollY)}px`
      brake.style.height = `${S4 - F0 + vh * 0.1}px`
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
      const widen = wide ? glide(span(y, r6Top - vh, F0)) : 1
      r6.style.setProperty('--widen', widen.toFixed(4))
      // phones: the measurement comes up over the held document until only its head is left
      if (!wide) {
        const docTop = doc.getBoundingClientRect().top
        const cut = docH - Math.min(docH, Math.max(head, footY - y - docTop))
        doc.style.clipPath = cut > 0.5 ? `inset(0 0 ${cut.toFixed(1)}px 0)` : ''
      }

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
      r6.toggleAttribute('data-wait', y < S4)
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
    board.setAttribute('data-live', '')
    target.setAttribute('data-live', '')
    const resized = new ResizeObserver(remeasure)
    measure()
    write()
    void document.fonts.ready.then(remeasure)
    window.addEventListener('scroll', schedule, { passive: true })
    const unResize = onResize(remeasure)
    resized.observe(document.body)
    return () => {
      dead = true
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
