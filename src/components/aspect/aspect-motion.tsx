'use client'

import { useEffect } from 'react'

import { screenH } from '@/components/agents/screen'

type Ranged = Animation & { range?: [number, number] }

/** a thing comes in once it is 8% up the screen. The observer's screen reaches far up the page:
 * whatever is above that line counts as in, so a jump that skips a section (a link to it) still
 * lets it in */
const PASSED = '100000px 0px -8% 0px'
/** lines that come in together follow one another by this much */
const LINE_STEP = 45
/** code types in this long, whatever its length, after this pause: the heading or the picture
 * beside it goes first */
const TYPE_MIN = 500
const TYPE_MAX = 1600
const TYPE_WAIT = 350
/** a picture opens from a tall phone crop to its full frame, the plugin's own subject */
const CROP = 9 / 16

type Typer = {
  text: string
  /** where the n-th visible character ends: spaces and indents come with the next one */
  marks: number[]
  done: Text
  rest: Text
  token: number
  raf: number
  wait: number
  /** lets the row's next block go; a stopped block lets it go too */
  free?: () => void
}

/**
 * The page below the demo, in motion. Built for iPad and iPhone Safari first: there the page
 * scrolls natively and anything moved frame by frame from the scroll position arrives a frame late,
 * so it shakes against the text around it (owner, 2026-12-05). So:
 * - `[data-sheet]` stands still once its bottom reaches the screen's bottom, and the next section
 *   comes up over it: a sticky top, which the browser itself keeps in step with the scroll;
 * - the text in `[data-reveal]` sections rises line by line from under a hard edge, headings
 *   slower than the text under them; an answer (`data-lag`, `data-step`) is written out after its
 *   question instead;
 * - code and the install command type themselves out, one block after another in a row;
 * - `[data-crop]` pictures open from a tall phone crop to their full frame;
 * - the release list is a timeline: its line runs down and each release comes in as it is reached;
 * - all of these are timed: the scroll only starts them (and takes them back when they go back
 *   below the screen);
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
      (el) => !el.parentElement?.closest(TEXT) && !el.closest('.apx-cmd, pre, .apx-rel ol')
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
    // code types itself out: what is not typed yet keeps its place, unseen, so nothing reflows
    const typers = new Map<HTMLElement, Typer>()
    for (const el of document.querySelectorAll<HTMLElement>(
      '[data-reveal] pre, [data-reveal] .apx-cmd code'
    )) {
      nodes.set(el, [...el.childNodes])
      const text = el.textContent ?? ''
      const marks: number[] = []
      for (let i = 0; i < text.length; i++) if (!/\s/.test(text[i])) marks.push(i)
      marks.push(text.length)
      const done = document.createTextNode('')
      const rest = document.createTextNode(text)
      const caret = document.createElement('span')
      caret.className = 'apx-type__caret'
      caret.setAttribute('aria-hidden', 'true')
      const unseen = document.createElement('span')
      unseen.className = 'apx-type__rest'
      unseen.append(rest)
      el.replaceChildren(done, caret, unseen)
      typers.set(el, { text, marks, done, rest, token: 0, raf: 0, wait: 0 })
    }
    const show = (t: Typer, n: number) => {
      const cut = n <= 0 ? 0 : t.marks[Math.min(n, t.marks.length - 1)]
      const at = n >= t.marks.length - 1 ? t.text.length : cut
      t.done.data = t.text.slice(0, at)
      t.rest.data = t.text.slice(at)
    }
    const stop = (el: HTMLElement, t: Typer) => {
      t.token++
      cancelAnimationFrame(t.raf)
      clearTimeout(t.wait)
      t.free?.()
      t.free = undefined
      el.toggleAttribute('data-typing', false)
    }
    /** the command's button lights up once the command is typed */
    const lit = (el: HTMLElement, on: boolean) =>
      el.closest('.apx-cmd')?.toggleAttribute('data-lit', on)
    const blank = (el: HTMLElement) => {
      const t = typers.get(el)!
      stop(el, t)
      show(t, 0)
      lit(el, false)
    }
    const whole = (el: HTMLElement) => {
      const t = typers.get(el)!
      stop(el, t)
      show(t, t.marks.length)
      lit(el, true)
    }
    // blocks in one row type one after another, not all at once
    const queue = new Map<Element, Promise<void>>()
    const type = (el: HTMLElement) => {
      const t = typers.get(el)!
      stop(el, t)
      show(t, 0)
      const mine = t.token
      const row = el.closest('article, section') ?? el
      const go = () =>
        new Promise<void>((res) => {
          if (mine !== t.token) return res()
          t.free = res
          const total = t.marks.length - 1
          const ms = Math.min(TYPE_MAX, Math.max(TYPE_MIN, total * 9))
          let t0 = 0
          const tick = (now: number) => {
            if (mine !== t.token) return res()
            t0 ||= now
            const k = Math.min(1, (now - t0) / ms)
            show(t, Math.round(k * total))
            if (k < 1) {
              t.raf = requestAnimationFrame(tick)
              return
            }
            el.toggleAttribute('data-typing', false)
            lit(el, true)
            res()
          }
          t.wait = window.setTimeout(() => {
            if (mine !== t.token) return res()
            el.toggleAttribute('data-typing', true)
            t.raf = requestAnimationFrame(tick)
          }, TYPE_WAIT)
        })
      const next = (queue.get(row) ?? Promise.resolve()).then(go)
      queue.set(row, next)
    }
    for (const el of typers.keys()) blank(el)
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
    for (const el of pieces) if (!texts.has(el)) el.replaceChildren(framed(nodes.get(el)!))
    let width = 0
    const split = () => {
      for (const [el, text] of texts) {
        // text already shown stays shown in its new lines, without moving again
        const shown = !!el.querySelector('.apx-line[data-in]')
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
        const wins = lines.map((l) => framed([document.createTextNode(l)]))
        if (shown)
          for (const w of wins) {
            w.toggleAttribute('data-in', true)
            w.toggleAttribute('data-now', true)
          }
        el.replaceChildren(...wins)
      }
    }

    // a line goes in once it is up the screen and out again only when it goes back below it; a
    // line already above the screen when it is first seen is in, without a move
    const seen = new IntersectionObserver(
      (entries) => {
        const coming = entries
          .filter(
            (e) =>
              e.isIntersecting &&
              !e.target.hasAttribute('data-in') &&
              e.boundingClientRect.bottom > 0
          )
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        // a line moves its inside; a rule, a picture or a list moves itself
        const mover = (t: Element) =>
          (t.classList.contains('apx-line') ? t.firstElementChild : t) as HTMLElement
        coming.forEach((e, i) => {
          const t = e.target as HTMLElement
          const inner = mover(t)
          // an answer waits for its question, and its lines follow at their own pace
          const paced = t.closest<HTMLElement>('[data-step]')
          // counted among its own lines that come in now, so a late line does not wait for the
          // ones already shown
          const delay = paced
            ? Number(paced.dataset.lag ?? 0) +
              coming.slice(0, i).filter((o) => paced.contains(o.target)).length *
                Number(paced.dataset.step)
            : Math.min(i, 16) * LINE_STEP
          inner.style.transitionDelay = `${delay}ms`
          t.toggleAttribute('data-in', true)
        })
        // blocks that come in together type in reading order (the command before its config)
        coming
          .map((e) => e.target as HTMLElement)
          .filter((t) => typers.has(t))
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
          )
          .forEach(type)
        for (const e of entries) {
          const t = e.target as HTMLElement
          if (e.isIntersecting && (t.hasAttribute('data-in') || e.boundingClientRect.bottom > 0))
            continue
          mover(t).style.transitionDelay = '0ms'
          if (!e.isIntersecting) {
            // below the line again
            t.toggleAttribute('data-in', false)
            t.toggleAttribute('data-now', false)
            if (typers.has(t)) blank(t)
          } else {
            // above the screen without ever being seen in it: in place, no move
            t.toggleAttribute('data-in', true)
            t.toggleAttribute('data-now', true)
            if (typers.has(t)) whole(t)
          }
        }
      },
      { rootMargin: PASSED }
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
          for (const el of s.querySelectorAll('.apx-line, .apx-rule, [data-crop], .apx-rel ol'))
            seen.observe(el)
        for (const el of typers.keys()) seen.observe(el)
      }

      // a picture's tall crop, as insets on its sides, from its own shape
      for (const img of document.querySelectorAll<HTMLElement>('[data-reveal] [data-crop]')) {
        const r = img.offsetWidth / (img.offsetHeight || 1)
        img.style.setProperty(
          '--apx-crop',
          `${Math.max(0, ((1 - CROP / r) / 2) * 100).toFixed(2)}%`
        )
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
      for (const [el, t] of typers) {
        stop(el, t)
        lit(el, false)
      }
      for (const [el, kept] of nodes) el.replaceChildren(...kept)
      for (const s of sections) s.removeAttribute('data-moving')
      for (const el of document.querySelectorAll<HTMLElement>('[data-sheet]')) el.style.top = ''
    }
  }, [])

  return null
}
