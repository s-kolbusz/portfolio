'use client'

import { useEffect } from 'react'

import { screenH } from '@/components/agents/screen'

type Ranged = Animation & { range?: [number, number] }

/** text rises line by line out of a hard edge, as it comes up the screen */
const LINE_START = 0.92
const LINE_RUN = 0.22

/**
 * The page below the demo, in motion, all scrubbed by the scroll both ways:
 * - `[data-sheet]` stands still once its bottom reaches the screen's bottom, and the next section
 *   comes up over it (a sticky top, so the browser does it, in step with the scroll);
 * - all the text in `[data-reveal]` sections rises line by line from under a hard edge;
 * - `[data-depth]` elements move a little slower than the page, so they lie deeper.
 */
export function AspectMotion() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const scrollTimeline = typeof ScrollTimeline !== 'undefined'
    let anims: Ranged[] = []
    const retired: Ranged[] = []

    const play = (el: Element, k: Keyframe[], from: number, to: number): Ranged => {
      to = Math.max(from + 0.1, to)
      if (scrollTimeline) {
        return el.animate(k, {
          fill: 'both',
          easing: 'linear',
          timeline: new ScrollTimeline({ source: document.documentElement, axis: 'block' }),
          rangeStart: `${from.toFixed(1)}px`,
          rangeEnd: `${to.toFixed(1)}px`,
        } as KeyframeAnimationOptions)
      }
      const a: Ranged = el.animate(k, { duration: 1000, fill: 'both', easing: 'linear' })
      a.pause()
      a.range = [from, to]
      return a
    }

    /** an element's place on the page by layout: no transforms, and a sticky one where it was */
    const pageTop = (el: HTMLElement) => {
      let y = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
        y += e.offsetTop
      return y
    }

    // every piece of text in a `[data-reveal]` section moves, not some of it: plain text is laid
    // out in lines, each line in its own window; text with markup inside (a list row, a pair of
    // links) moves as one line. The nodes React rendered are kept and put back on the way out
    const TEXT = 'h2, h3, p, figcaption, dt, dd, li, a.apx-more'
    const pieces = [...document.querySelectorAll<HTMLElement>(`[data-reveal] :is(${TEXT})`)].filter(
      (el) => !el.parentElement?.closest(TEXT) && !el.closest('.apx-cmd, pre')
    )
    const texts = new Map<HTMLElement, string>()
    const nodes = new Map<HTMLElement, Node[]>()
    for (const el of pieces) {
      nodes.set(el, [...el.childNodes])
      if (!el.children.length) texts.set(el, el.textContent ?? '')
    }
    const framed = (content: Node[]) => {
      const win = document.createElement('span')
      win.className = 'apx-line'
      const inner = document.createElement('span')
      inner.className = 'apx-line__in'
      inner.append(...content)
      win.append(inner)
      return win
    }
    // text with markup: one window, made once
    for (const [el, kept] of nodes) if (!texts.has(el)) el.replaceChildren(framed(kept))
    let width = 0
    const split = () => {
      for (const [el, text] of texts) {
        el.textContent = ''
        // split on plain spaces only: a non-breaking space keeps a one-letter word with the next
        const words = text.split(/[ \t\r\n]+/).filter(Boolean)
        const spans = words.map((w, i) => {
          const s = document.createElement('span')
          s.textContent = i < words.length - 1 ? `${w} ` : w
          el.append(s)
          return s
        })
        // words that share a line share a top; each line gets its own hard-edged window
        const lines: string[] = []
        let top = Number.NaN
        for (const s of spans) {
          if (s.offsetTop !== top) lines.push('')
          top = s.offsetTop
          lines[lines.length - 1] += s.textContent
        }
        el.replaceChildren(...lines.map((l) => framed([document.createTextNode(l)])))
      }
    }

    let dead = false
    let built: number[] = []
    const build = () => {
      if (dead) return
      const vh = screenH()
      const vw = document.documentElement.clientWidth
      if (vw !== width) {
        width = vw
        split()
        // new line elements: their animations are made again whatever the measures say
        built = []
      }

      // everything is measured with the sheets let go: a stuck element reports where it stands,
      // not where the page has it. Set again before the browser paints
      const sheets = [...document.querySelectorAll<HTMLElement>('[data-sheet]')]
      for (const el of sheets) el.style.top = ''
      const lines = pieces.flatMap((el) => [...el.querySelectorAll<HTMLElement>('.apx-line')])
      const deep = [...document.querySelectorAll<HTMLElement>('[data-depth]')]
      // and so is any sticky column on the way up (the Zakofy text stands beside its pictures)
      const held: [HTMLElement, string][] = []
      for (const el of [...lines, ...deep])
        for (let e = el.parentElement; e && e !== document.body; e = e.parentElement)
          if (getComputedStyle(e).position === 'sticky' && !held.some(([h]) => h === e)) {
            held.push([e, e.style.position])
            e.style.position = 'relative'
          }
      const lineTops = lines.map(pageTop)
      const deepTops = deep.map(pageTop)
      for (const [e, position] of held) e.style.position = position
      // a sheet stands from where its bottom meets the screen's bottom
      for (const el of sheets) el.style.top = `${Math.min(0, Math.round(vh - el.offsetHeight))}px`

      const key = [vh, vw, ...lineTops, ...deepTops, document.body.scrollHeight]
      if (key.length === built.length && key.every((v, i) => Math.abs(v - built[i]) <= 1.5)) return
      built = key

      const old = anims
      anims = []
      // each line rises as it comes up the screen, from its own place: so a column reads top down
      lines.forEach((win, n) => {
        const from = lineTops[n] - vh * LINE_START
        anims.push(
          play(
            win.firstElementChild!,
            [
              { transform: 'translateY(105%)', easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
              { transform: 'translateY(0%)' },
            ],
            from,
            from + vh * LINE_RUN
          )
        )
      })
      // deeper things lag the page: they run from below their place to above it while they cross
      // the screen, `depth` of a screen in all
      deep.forEach((el, n) => {
        const y = deepTops[n]
        const d = (parseFloat(el.dataset.depth ?? '0') * vh) / 2
        anims.push(
          play(
            el,
            [
              { transform: `translateY(${d.toFixed(1)}px)` },
              { transform: `translateY(${(-d).toFixed(1)}px)` },
            ],
            y - vh,
            y + el.offsetHeight
          )
        )
      })
      sync()
      retired.push(...old)
      const retire = () => {
        old.forEach((a) => a.cancel())
        for (const a of old) {
          const i = retired.indexOf(a)
          if (i >= 0) retired.splice(i, 1)
        }
      }
      void Promise.all(anims.map((a) => a.ready)).then(retire, retire)
    }

    let raf = 0
    const sync = () => {
      raf = 0
      for (const a of anims) {
        if (!a.range) continue
        const [from, to] = a.range
        a.currentTime = ((window.scrollY - from) / (to - from)) * 1000
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }
    let pending = 0
    const later = () => {
      if (dead) return
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(build)
    }
    const watch = new ResizeObserver(later)
    watch.observe(document.body)
    later()
    void document.fonts?.ready.then(() => {
      // lines depend on the font: lay them out again once it is in
      width = 0
      later()
    })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      dead = true
      watch.disconnect()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      anims.forEach((a) => a.cancel())
      retired.forEach((a) => a.cancel())
      for (const [el, kept] of nodes) el.replaceChildren(...kept)
      for (const el of document.querySelectorAll<HTMLElement>('[data-sheet]')) el.style.top = ''
    }
  }, [])

  return null
}
