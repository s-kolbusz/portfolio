'use client'

import { useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'
import { useScrollStore } from '@/lib/stores'

import { screenH } from './screen'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

type Row = 'title' | 'sub' | 'head' | 'body' | 'line'

/**
 * Handoff 3 -> 4 (scenario 2026-11-30; owner, same day: one sheet, edited, not two sheets crossfaded).
 * The session note is rewritten into the next session's brief on its way down: a caret deletes the
 * note's findings from the bottom up and its subtitle, then retypes the title ("Notatka po sesji" ->
 * "Zlecenie") and each heading into a line of the brief, and types the last line. Meanwhile the
 * sheet glides across the seam and takes the brief's size, and lands exactly on rule 4's brief
 * (same box, type and tilt), which only then takes over. The sessions drop starts its clock then, so
 * the first small drop leaves carrying it. Every step is a function of the scroll position, so
 * scrolling up types the note back. Without scripts or with reduced motion both sheets simply stand.
 * The wheel is a little heavier while the sheet is being rewritten.
 */
export function NoteToBrief({
  note,
  sub,
  items,
  brief,
  lines,
}: {
  note: string
  sub: string
  items: { head: string; body: string }[]
  brief: string
  lines: string[]
}) {
  const lenis = useScrollStore((state) => state.lenis)
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sheet = sheetRef.current
    const hold = document.querySelector<HTMLElement>('.ag-note-hold')
    const noteEl = hold?.querySelector<HTMLElement>('.ag-note')
    const r4 = document.querySelector<HTMLElement>('.ag-r4')
    const briefEl = r4?.querySelector<HTMLElement>('.ag-r4__brief')
    const caret = sheet?.querySelector<HTMLElement>('.ag-hand__caret')
    if (!sheet || !hold || !noteEl || !r4 || !briefEl || !caret) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // touch screens fly the sheet exactly as wider screens do (owner, 2026-12-03: a copy rewritten
    // in place over the note read as a second note, never agreed). It is fixed to the screen while
    // it travels, so the scroll never shakes it; only its slow glide comes from the script

    // Lenis 1.3 keeps the wheel speed in its VirtualScroll's options (see scroll-brake.tsx)
    const wheel = (lenis as unknown as { virtualScroll?: { options: { wheelMultiplier: number } } })
      ?.virtualScroll?.options
    const setWheel = (v: number) => {
      if (wheel) wheel.wheelMultiplier = v
    }

    // ---- the text: rows of the sheet, and the edits that turn the note into the brief ----
    const rowEls = Array.from(sheet.querySelectorAll<HTMLElement>('[data-row]'))
    const textEls = rowEls.map((el) => el.firstElementChild as HTMLElement)
    const from = rowEls.map((el) => el.dataset.from ?? '')
    const to = rowEls.map((el) => el.dataset.to ?? '')
    const kind = rowEls.map((el) => el.dataset.row as Row)
    const all = rowEls.map((_, i) => i)
    // bottom-up: the findings go first, then the subtitle; then top-down: title, the heads, the new line
    const order = [
      ...all.filter((i) => kind[i] === 'body').reverse(),
      ...all.filter((i) => kind[i] === 'sub'),
      ...all.filter((i) => kind[i] === 'title'),
      ...all.filter((i) => kind[i] === 'head' || kind[i] === 'line'),
    ]
    // a held backspace runs faster than typing
    const ERASE = 0.3
    const ops = order.map((i) => ({ i, erase: from[i].length * ERASE, type: to[i].length }))
    const total = ops.reduce((sum, op) => sum + op.erase + op.type, 0)

    let shown: string[] = []
    let caretAt = -1
    // k: how far the editing has got, 0..1
    const edit = (k: number) => {
      const text = [...from]
      const typed = from.map(() => false)
      let left = k * total
      let active = -1
      for (const op of ops) {
        if (left <= 0) break
        active = op.i
        if (left < op.erase) {
          text[op.i] = from[op.i].slice(0, Math.ceil(from[op.i].length * (1 - left / op.erase)))
          left = 0
          break
        }
        left -= op.erase
        typed[op.i] = true
        text[op.i] = to[op.i].slice(0, Math.min(to[op.i].length, Math.floor(left)))
        left -= op.type
      }
      text.forEach((s, i) => {
        if (shown[i] !== s) textEls[i].textContent = s
        rowEls[i].toggleAttribute('hidden', s === '' && i !== active)
        // a row takes the brief's type once its old words are gone
        rowEls[i].toggleAttribute('data-new', typed[i])
      })
      shown = text
      if (active !== caretAt) {
        if (active >= 0) rowEls[active].appendChild(caret)
        caretAt = active
      }
      caret.toggleAttribute('hidden', k <= 0 || k >= 1)
    }

    // ---- the geometry: the note's box and type at the start, the brief's at the end ----
    type Box = { x: number; y: number; w: number; rot: number }
    let A: Box = { x: 0, y: 0, w: 1, rot: 0 }
    let B: Box = { x: 0, y: 0, w: 1, rot: 0 }
    let pads: number[][] = [[], []]
    let sizes: Record<string, [number, number]> = {}
    let start = 0
    let end = 1
    const angle = (el: HTMLElement) => {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
      return (Math.atan2(m.b, m.a) * 180) / Math.PI
    }
    // the unrotated layout box, in page coordinates (both sheets turn about their centre)
    const box = (el: HTMLElement): Box => {
      const r = el.getBoundingClientRect()
      const w = el.offsetWidth
      const h = el.offsetHeight
      return {
        x: r.left + r.width / 2 - w / 2,
        y: r.top + window.scrollY + r.height / 2 - h / 2,
        w,
        rot: angle(el),
      }
    }
    const px = (el: Element | null, prop: string) =>
      el ? parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0 : 0
    const padOf = (el: HTMLElement) =>
      ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'].map((p) => px(el, p))
    const measure = () => {
      // the note from its layout and resting tilt: while it is still being laid down (the reveal
      // moves and turns it), its drawn box is not where it will rest
      const hr = hold.getBoundingClientRect()
      A = {
        x: hr.left + noteEl.offsetLeft - hold.offsetLeft,
        y: hr.top + window.scrollY + noteEl.offsetTop - hold.offsetTop,
        w: noteEl.offsetWidth,
        rot: parseFloat(getComputedStyle(noteEl).getPropertyValue('--tilt')) || 0,
      }
      B = box(briefEl)
      // rule 4's screen is pinned (sessions-drop.tsx): while it is stuck it is not where its layout
      // puts it, so take off how far it has been carried down its track
      const stage = briefEl.closest<HTMLElement>('.ag-r4__stage')
      const track = stage?.parentElement
      if (stage && track)
        B.y -= stage.getBoundingClientRect().top - track.getBoundingClientRect().top
      pads = [padOf(noteEl), padOf(briefEl)]
      const h3 = noteEl.querySelector('h3')
      const sub = noteEl.querySelector('h3 + p')
      const dt = noteEl.querySelector('dt')
      const dd = noteEl.querySelector('dd')
      const b = briefEl.querySelector('b')
      const line = briefEl.querySelector('span')
      const body = px(dd, 'font-size')
      const small = px(line, 'font-size')
      sizes = {
        title: [px(h3, 'font-size'), px(b, 'font-size')],
        sub: [px(sub, 'font-size'), small],
        head: [px(dt, 'font-size'), small],
        body: [body, small],
        gapTitle: [px(sub, 'margin-top'), px(b, 'margin-bottom')],
        gapHead: [px(dt, 'margin-top'), 0],
        gapBody: [px(dd, 'margin-top'), 0],
        lineH: [px(dd, 'line-height') / body, px(line, 'line-height') / small],
      }
      const vh = screenH()
      start = A.y - vh * 0.1
      end = B.y + briefEl.offsetHeight - vh * 0.94
      if (end < start + vh * 0.5) end = start + vh * 0.8
    }

    let raf = 0
    let last = -1
    let braking = false
    const write = () => {
      raf = 0
      // the rounded value decides everything: with the exact one, a scroll that stopped a hair short
      // of the end (rounded to 1) left the sheet flying and rule 4 waiting until the scroll came back
      const t = Math.round(clamp01((window.scrollY - start) / (end - start)) * 1000) / 1000
      if (t === last) return
      last = t
      const flying = t > 0 && t < 1
      // the note stays until the sheet leaves it; the brief shows only once the sheet is on it
      hold.style.visibility = t > 0 ? 'hidden' : ''
      briefEl.style.visibility = t < 1 ? 'hidden' : ''
      sheet.toggleAttribute('hidden', !flying)
      r4.toggleAttribute('data-wait', t < 1)
      if (flying || braking) setWheel(flying ? 1 - 0.45 * Math.sin(Math.PI * t) : 1)
      braking = flying
      if (!flying) return

      // 1. in place, on rule 3's ground and at full size: the findings are deleted, the title and
      //    the heads retyped; then it takes the brief's size, shrinking towards its right edge (away
      //    from rule 4's heading, which is rising below)
      // 2. it goes down beside the heading, then left under it, onto the brief
      const z = glide(span(t, 0.34, 0.7))
      const zy = glide(span(t, 0.46, 0.86))
      const zx = glide(span(t, 0.62, 0.96))
      edit(span(t, 0.03, 0.56))
      const w = lerp(A.w, B.w, z)
      const x = lerp(A.x + A.w - w, B.x, zx)
      const y = lerp(A.y - start, B.y - end, zy)
      const s = sheet.style
      s.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${lerp(A.rot, B.rot, z).toFixed(2)}deg)`
      s.width = `${w.toFixed(1)}px`
      s.padding = pads[0].map((p, i) => `${lerp(p, pads[1][i], z).toFixed(1)}px`).join(' ')
      for (const [key, [a, b]] of Object.entries(sizes)) {
        s.setProperty(
          `--${key}`,
          key === 'lineH' ? lerp(a, b, z).toFixed(3) : `${lerp(a, b, z).toFixed(2)}px`
        )
      }
      s.setProperty('--z', z.toFixed(3))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write)
    }
    const remeasure = () => {
      const was = [hold.style.visibility, briefEl.style.visibility]
      hold.style.visibility = ''
      briefEl.style.visibility = ''
      measure()
      hold.style.visibility = was[0]
      briefEl.style.visibility = was[1]
      last = -1
      write()
    }
    // anything above that changes height (fonts, images, the other plates) moves both sheets
    const resized = new ResizeObserver(remeasure)

    edit(0)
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
      hold.style.visibility = ''
      briefEl.style.visibility = ''
      sheet.setAttribute('hidden', '')
      r4.removeAttribute('data-wait')
      if (braking) setWheel(1)
    }
  }, [lenis])

  // each row: what it says in the note, and what the same row says in the brief
  const rows: { row: Row; from: string; to: string }[] = [
    { row: 'title', from: note, to: brief },
    { row: 'sub', from: sub, to: '' },
    ...items.flatMap((item, i) => [
      { row: 'head' as const, from: item.head, to: lines[i] ?? '' },
      { row: 'body' as const, from: item.body, to: '' },
    ]),
    ...lines.slice(items.length).map((line) => ({ row: 'line' as const, from: '', to: line })),
  ]

  return (
    // the sheet's place in the page on touch screens (agents.css); elsewhere it is fixed and this
    // box has no size
    <div className="ag-hand-at">
      <div ref={sheetRef} className="ag-hand" aria-hidden="true" hidden>
        {rows.map((r, i) => (
          <p key={i} className="ag-hand__row" data-row={r.row} data-from={r.from} data-to={r.to}>
            <span>{r.from}</span>
          </p>
        ))}
        <i className="ag-hand__caret" hidden />
      </div>
    </div>
  )
}
