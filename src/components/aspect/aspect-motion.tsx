'use client'

import { useEffect } from 'react'

import { screenH } from '@/components/agents/screen'

type Ranged = Animation & { range?: [number, number] }

/** a line rises once it is this far up the screen, and the lines that come in together follow
 * one another by this much */
const LINE_IN = '0px 0px -8% 0px'
const LINE_STEP = 45

/**
 * The page below the demo, in motion. Built for iPad and iPhone Safari first: there the page
 * scrolls natively and anything moved frame by frame from the scroll position arrives a frame late,
 * so it shakes against the text around it (owner, 2026-12-05). So:
 * - `[data-sheet]` stands still once its bottom reaches the screen's bottom, and the next section
 *   comes up over it: a sticky top, which the browser itself keeps in step with the scroll;
 * - all the text in `[data-reveal]` sections rises line by line from under a hard edge, each line
 *   a timed transition the scroll only starts (and reverses, when it goes back below the screen);
 * - `[data-depth]` elements move a little slower than the page, so they lie deeper: scroll-linked,
 *   so only where a mouse or trackpad drives the scroll through Lenis, never on touch.
 */
export function AspectMotion() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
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
    const sections = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    const found = [...document.querySelectorAll<HTMLElement>(`[data-reveal] :is(${TEXT})`)].filter(
      (el) => !el.parentElement?.closest(TEXT) && !el.closest('.apx-cmd, pre')
    )
    // a row laid out in columns (a release: version, date, line) moves column by column, so the
    // row keeps its grid
    const pieces = found.flatMap((el) => {
      const d = getComputedStyle(el).display
      if (!el.children.length || !(d === 'grid' || d === 'flex')) return [el]
      return [...el.children].filter((k): k is HTMLElement => !k.matches('.apx-rule'))
    })
    const texts = new Map<HTMLElement, string>()
    const nodes = new Map<HTMLElement, Node[]>()
    for (const el of pieces) {
      nodes.set(el, [...el.childNodes])
      if (!el.children.length) texts.set(el, el.textContent ?? '')
    }
    // code moves line by line too, by its own line breaks
    const code = [...document.querySelectorAll<HTMLElement>('[data-reveal] pre')]
    for (const el of code) nodes.set(el, [...el.childNodes])
    const framed = (content: Node[]) => {
      const win = document.createElement('span')
      win.className = 'apx-line'
      const inner = document.createElement('span')
      inner.className = 'apx-line__in'
      inner.append(...content)
      win.append(inner)
      return win
    }
    // text with markup: one window, made once; code: a window a line
    for (const el of pieces) if (!texts.has(el)) el.replaceChildren(framed(nodes.get(el)!))
    for (const el of code)
      el.replaceChildren(
        ...(el.textContent ?? '')
          .split('\n')
          .map((l) => framed([document.createTextNode(l || ' ')]))
      )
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

    // a line goes in once it is up the screen and out again only when it goes back below it; a
    // line already above the screen when it is first seen is in, without a move
    const seen = new IntersectionObserver(
      (entries) => {
        const coming = entries
          .filter((e) => e.isIntersecting && !e.target.hasAttribute('data-in'))
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        // a line moves its inside; a rule or a picture moves itself
        const mover = (t: Element) =>
          (t.classList.contains('apx-line') ? t.firstElementChild : t) as HTMLElement
        coming.forEach((e, i) => {
          const inner = mover(e.target)
          inner.style.transitionDelay = `${Math.min(i, 16) * LINE_STEP}ms`
          e.target.toggleAttribute('data-in', true)
        })
        for (const e of entries) {
          if (e.isIntersecting) continue
          const inner = mover(e.target)
          const below = e.boundingClientRect.top >= (e.rootBounds?.bottom ?? innerHeight)
          inner.style.transitionDelay = '0ms'
          if (below) {
            e.target.toggleAttribute('data-in', false)
            e.target.toggleAttribute('data-now', false)
          } else if (!e.target.hasAttribute('data-in')) {
            e.target.toggleAttribute('data-in', true)
            e.target.toggleAttribute('data-now', true)
          }
        }
      },
      { rootMargin: LINE_IN }
    )

    // the hidden starting states (rules not drawn, pictures not up) apply only from here on
    for (const s of sections) s.toggleAttribute('data-moving', true)

    let dead = false
    let built: number[] = []
    const build = () => {
      if (dead) return
      const vh = screenH()
      const vw = document.documentElement.clientWidth
      if (vw !== width) {
        width = vw
        split()
        // the new lines are watched instead of the old ones
        seen.disconnect()
        for (const s of sections)
          for (const el of s.querySelectorAll('.apx-line, .apx-rule, [data-rise]')) seen.observe(el)
      }

      // everything is measured with the sheets let go: a stuck element reports where it stands,
      // not where the page has it. Set again before the browser paints
      const sheets = [...document.querySelectorAll<HTMLElement>('[data-sheet]')]
      for (const el of sheets) el.style.top = ''
      const deep = fine ? [...document.querySelectorAll<HTMLElement>('[data-depth]')] : []
      // and so is any sticky column on the way up (the Zakofy text stands beside its pictures)
      const held: [HTMLElement, string][] = []
      for (const el of deep)
        for (let e = el.parentElement; e && e !== document.body; e = e.parentElement)
          if (getComputedStyle(e).position === 'sticky' && !held.some(([h]) => h === e)) {
            held.push([e, e.style.position])
            e.style.position = 'relative'
          }
      const deepTops = deep.map(pageTop)
      for (const [e, position] of held) e.style.position = position
      // a sheet stands from where its bottom meets the screen's bottom
      for (const el of sheets) el.style.top = `${Math.min(0, Math.round(vh - el.offsetHeight))}px`

      const key = [vh, vw, ...deepTops, document.body.scrollHeight]
      if (key.length === built.length && key.every((v, i) => Math.abs(v - built[i]) <= 1.5)) return
      built = key

      const old = anims
      anims = []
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
      seen.disconnect()
      watch.disconnect()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      anims.forEach((a) => a.cancel())
      retired.forEach((a) => a.cancel())
      for (const [el, kept] of nodes) el.replaceChildren(...kept)
      for (const s of sections) s.removeAttribute('data-moving')
      for (const el of document.querySelectorAll<HTMLElement>('[data-sheet]')) el.style.top = ''
    }
  }, [])

  return null
}
