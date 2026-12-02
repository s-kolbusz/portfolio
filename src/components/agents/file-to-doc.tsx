'use client'

import { useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'

import { screenH } from './screen'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Handoff 4 -> 5: the file on top of rule 4's stack ("a file and a few sentences") is ONE sheet that
 * stays on the screen when rule 4's pinned screen lets go, goes over to the Linear half of rule 5
 * while a caret rewrites it into the document's title, and lands exactly on that title, which then
 * takes over. What a session wrote comes back only from the tool that can be read. It follows the
 * scroll both ways and runs only while rule 4 is pinned (sessions-drop.tsx sets data-play).
 */
export function FileToDoc({ file, title }: { file: string; title: string }) {
  const sheetRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const sheet = sheetRef.current
    const stage = document.querySelector<HTMLElement>('.ag-r4__stage')
    const track = stage?.parentElement
    const source = stage?.querySelector<HTMLElement>('.ag-r4__stack[data-stack="1"]')
    const r5 = document.querySelector<HTMLElement>('.ag-r5')
    const target = r5?.querySelector<HTMLElement>('.ag-r5__file')
    const panel = target?.closest<HTMLElement>('.ag-split__linear')
    const textEl = sheet?.querySelector<HTMLElement>('span')
    const caret = sheet?.querySelector<HTMLElement>('i')
    if (!sheet || !stage || !track || !source || !r5 || !target || !panel || !textEl || !caret)
      return

    const px = (el: Element, prop: string) =>
      parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0
    const padOf = (el: HTMLElement) =>
      ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'].map((p) => px(el, p))
    const rotOf = (el: HTMLElement) => {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
      return (Math.atan2(m.b, m.a) * 180) / Math.PI
    }

    type Box = { x: number; y: number; rot: number; fs: number; lh: number; pad: number[] }
    let A: Box = { x: 0, y: 0, rot: 0, fs: 12, lh: 1, pad: [0, 0, 0, 0] }
    let B: Box = { x: 0, y: 0, rot: 0, fs: 12, lh: 1, pad: [0, 0, 0, 0] }
    let start = 0
    let end = 1
    const measure = () => {
      const vh = screenH()
      // the file where it lies when the pinned screen lets go: the stage is then at the screen's top
      A = {
        x: stage.getBoundingClientRect().left + source.offsetLeft,
        y: source.offsetTop,
        rot: rotOf(source),
        fs: px(source, 'font-size'),
        lh: px(source, 'line-height') / px(source, 'font-size'),
        pad: padOf(source),
      }
      // the title in its page place, with the Linear half where it comes to rest (and its document
      // not held: linear-to-board.tsx holds it later)
      const doc = target.closest<HTMLElement>('.ag-split__doc')
      const held = [doc?.style.position ?? '', doc?.style.top ?? '']
      if (doc) {
        doc.style.position = 'relative'
        doc.style.top = '0'
      }
      panel.style.transform = 'none'
      const r = target.getBoundingClientRect()
      panel.style.transform = ''
      if (doc) [doc.style.position, doc.style.top] = held
      B = {
        x: r.left + r.width / 2 - target.offsetWidth / 2,
        y: r.top + window.scrollY + r.height / 2 - target.offsetHeight / 2,
        rot: rotOf(target),
        fs: px(target, 'font-size'),
        lh: px(target, 'line-height') / px(target, 'font-size'),
        pad: padOf(target),
      }
      const tr = track.getBoundingClientRect()
      start = tr.top + window.scrollY + track.offsetHeight - vh
      // lands once the Linear half is in (agents.css .ag-split__linear: --in is 1 at --p 0.36) and
      // before its lines are written (from --p 0.43); rule 5's --p runs with at = 0.7 (Progress)
      const r5top = r5.getBoundingClientRect().top + window.scrollY
      end = r5top - vh * 0.7 + 0.395 * r5.offsetHeight
      if (end < start + vh * 0.5) end = start + vh * 0.5
    }

    let shown = ''
    const edit = (k: number) => {
      // k: 0 the file's words .. 0.25 erased .. 1 the title typed (never an empty sheet)
      const s =
        k < 0.25
          ? file.slice(0, Math.ceil(file.length * (1 - k / 0.25)))
          : title.slice(0, Math.max(1, Math.floor(title.length * ((k - 0.25) / 0.75))))
      if (s !== shown) {
        textEl.textContent = s
        shown = s
      }
      sheet.toggleAttribute('data-doc', k >= 0.25)
      caret.hidden = k <= 0 || k >= 1
    }

    let raf = 0
    let last = -1
    const write = () => {
      raf = 0
      const playing = stage.hasAttribute('data-play')
      // the rounded value decides everything (a scroll resting a hair short of the end is the end)
      const t = playing
        ? Math.round(clamp01((window.scrollY - start) / (end - start)) * 1e4) / 1e4
        : 1
      if (t === last) return
      last = t
      const flying = playing && t > 0 && t < 1
      source.style.opacity = playing && t > 0 ? '0' : ''
      // opacity, not visibility: the title stays in the accessibility tree while the sheet flies
      target.style.opacity = playing && t < 1 ? '0' : ''
      sheet.hidden = !flying
      if (!flying) return

      // the words change once it is over the Linear half, not while it hangs where it was
      edit(span(t, 0.55, 0.92))
      const f = glide(span(t, 0.5, 0.92))
      // the stack is placed by sessions-drop.tsx, which may have moved it since
      A.x = stage.getBoundingClientRect().left + source.offsetLeft
      A.y = source.offsetTop
      const bY = B.y - window.scrollY
      const x = lerp(A.x, B.x, glide(span(t, 0.35, 0.95)))
      const y = lerp(A.y, bY, glide(span(t, 0.3, 1)))
      const rot = lerp(A.rot, B.rot, glide(span(t, 0.2, 0.9)))
      const st = sheet.style
      st.setProperty('--fs', `${lerp(A.fs, B.fs, f).toFixed(2)}px`)
      st.setProperty('--lh', lerp(A.lh, B.lh, f).toFixed(3))
      st.padding = A.pad.map((p, i) => `${lerp(p, B.pad[i], f).toFixed(1)}px`).join(' ')
      st.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write)
    }
    const remeasure = () => {
      measure()
      last = -1
      write()
    }
    // anything above that changes height (fonts, the other plates) moves both ends
    const resized = new ResizeObserver(remeasure)
    edit(0)
    measure()
    write()
    void document.fonts.ready.then(remeasure)
    window.addEventListener('scroll', schedule, { passive: true })
    const unResize = onResize(remeasure)
    resized.observe(document.body)
    // sessions-drop.tsx turns data-play on and off
    const watch = new MutationObserver(remeasure)
    watch.observe(stage, { attributes: true, attributeFilter: ['data-play'] })
    return () => {
      resized.disconnect()
      watch.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      unResize()
      source.style.opacity = ''
      target.style.opacity = ''
      sheet.hidden = true
    }
  }, [file, title])

  return (
    <p ref={sheetRef} className="ag-slip ag-file" aria-hidden="true" hidden>
      <span>{file}</span>
      <i hidden />
    </p>
  )
}
