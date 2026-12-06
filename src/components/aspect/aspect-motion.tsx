'use client'

import { useEffect } from 'react'

import { screenH } from '@/components/agents/screen'

type Ranged = Animation & { range?: [number, number] }

/** a picture opens from a tall phone crop to its full frame, the plugin's own subject */
const CROP = 9 / 16
const SETTLE = 'cubic-bezier(0.16, 1, 0.3, 1)'
const POP = 'cubic-bezier(0.34, 1.5, 0.64, 1)'
const OPEN = 'cubic-bezier(0.7, 0, 0.2, 1)'

type Typer = {
  text: string
  /** where the n-th visible character ends: spaces and indents come with the next one */
  marks: number[]
  done: Text
  rest: Text
  /** the stretch of scroll over which it types, in page pixels */
  from: number
  to: number
}

/**
 * The page below the demo, in motion. Every motion is bound to the scroll (owner, 2026-12-06):
 * each runs over its own stretch of page pixels on the page's scroll timeline, goes forward as the
 * page goes down and back as it goes up, and never plays by itself. The same timeline the walk at
 * the top uses, which the owner checked on his iPad.
 * - `[data-sheet]` stands still once its bottom reaches the screen's bottom, and the next section
 *   comes up over it (sticky);
 * - the text in `[data-reveal]` sections rises line by line from under a hard edge as each line
 *   comes up the screen, headings over a longer stretch than the text under them; FAQ answers are
 *   wiped in later and calmer than their questions; the Zakofy text rises once the demo's photo
 *   has landed on its banner;
 * - code and the install command type as the page goes, one block after another in a row; the
 *   copy button fills with ink right after its command;
 * - `[data-crop]` pictures open from a tall phone crop to their full frame;
 * - the release list is a timeline: its line runs down and each release comes in where it reaches;
 * - `[data-depth]` elements lag the page a little: only with a mouse or trackpad.
 */
export function AspectMotion() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
    const timeline =
      typeof ScrollTimeline !== 'undefined'
        ? new ScrollTimeline({ source: document.documentElement, axis: 'block' })
        : null
    let anims: Ranged[] = []
    const retired: Ranged[] = []

    const play = (el: Element, k: Keyframe[], from: number, to: number): Ranged => {
      to = Math.max(from + 0.1, to)
      if (timeline) {
        return el.animate(k, {
          fill: 'both',
          easing: 'linear',
          timeline,
          rangeStart: `${from.toFixed(1)}px`,
          rangeEnd: `${to.toFixed(1)}px`,
        } as KeyframeAnimationOptions)
      }
      const a: Ranged = el.animate(k, { duration: 1000, fill: 'both', easing: 'linear' })
      a.pause()
      a.range = [from, to]
      return a
    }

    /** an element's place on the page by layout (read with every sticky element let go) */
    const pageTop = (el: HTMLElement) => {
      let y = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
        y += e.offsetTop
      return y
    }

    // every piece of text in a `[data-reveal]` section moves, not some of it: plain text is laid
    // out in lines, each line in its own window; text with markup inside (a pair of links) moves as
    // one line. The nodes React rendered are kept and put back on the way out
    const TEXT = 'h2, h3, p, figcaption, dt, dd, li, a.apx-more'
    const sections = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    const found = [...document.querySelectorAll<HTMLElement>(`[data-reveal] :is(${TEXT})`)].filter(
      (el) => !el.parentElement?.closest(TEXT) && !el.closest('.apx-cmd, pre, .apx-rel ol')
    )
    // a row laid out in columns moves column by column, so the row keeps its grid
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
    const framed = (content: Node[]) => {
      const win = document.createElement('span')
      win.className = 'apx-line'
      const inner = document.createElement('span')
      inner.className = 'apx-line__in'
      inner.append(...content)
      win.append(inner)
      return win
    }
    for (const el of pieces) if (!texts.has(el)) el.replaceChildren(framed(nodes.get(el)!))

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
      typers.set(el, { text, marks, done, rest, from: Infinity, to: Infinity })
    }
    // the contact block (shared, so only arranged here, and set back on the way out): its address in
    // three parts, each in its own mask; a crop frame of four edges and a focal cross around it; a rule
    // over each way in
    const mk = (cls: string) => {
      const e = document.createElement('span')
      e.className = cls
      return e
    }
    const ct = document.querySelector<HTMLElement>('.apx .ct')
    const ctMain = ct?.querySelector<HTMLElement>('.ct-main')
    const addr = ct?.querySelector<HTMLElement>('.ct-addr')
    const ctParts: HTMLElement[] = []
    const edges: HTMLElement[] = []
    const ctCross = mk('apx-ct-cross')
    const ctRules: HTMLElement[] = []
    if (ct && ctMain && addr) {
      nodes.set(addr, [...addr.childNodes])
      nodes.set(ctMain, [...ctMain.childNodes])
      const groups: Node[][] = [[], [], []]
      let g = 0
      for (const n of [...addr.childNodes]) {
        if (n instanceof HTMLElement && n.classList.contains('ct-at')) g = 1
        if (n instanceof HTMLElement && n.classList.contains('ct-dom')) g = 2
        groups[g].push(n)
      }
      addr.replaceChildren(
        ...groups.map((kids) => {
          const m = mk('apx-ct-m')
          const part = mk('apx-ct-p')
          part.append(...kids)
          m.append(part)
          ctParts.push(part)
          return m
        })
      )
      for (const side of ['t', 'r', 'b', 'l']) edges.push(mk(`apx-ct-edge apx-ct-edge--${side}`))
      for (const e of [...edges, ctCross]) e.setAttribute('aria-hidden', 'true')
      ctMain.append(...edges, ctCross)
      for (const li of ct.querySelectorAll<HTMLElement>('.ct-ways li')) {
        nodes.set(li, [...li.childNodes])
        const rule = mk('apx-ct-rule')
        rule.setAttribute('aria-hidden', 'true')
        li.prepend(rule)
        ctRules.push(rule)
      }
    }

    const typed = new Map<HTMLElement, number>()
    const show = (el: HTMLElement, t: Typer, n: number) => {
      if (typed.get(el) === n) return
      typed.set(el, n)
      const at = n >= t.marks.length - 1 ? t.text.length : n <= 0 ? 0 : t.marks[n]
      t.done.data = t.text.slice(0, at)
      t.rest.data = t.text.slice(at)
    }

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

    /** numbers the scroll counts from one value to another (the focal point, recounted) */
    type Count = {
      el: HTMLElement
      from: number
      to: number
      a: number
      b: number
      v: [number, number]
    }
    let counts: Count[] = []

    const stack = document.querySelector<HTMLElement>('.apx-stack')
    const origin = document.querySelector<HTMLElement>('#zakofy')
    let dead = false
    let built: number[] = []
    const build = () => {
      if (dead) return
      const vh = screenH()
      // decisions sit side by side from 900px; below that the code comes under its scene
      const wide = matchMedia('(min-width: 900px)').matches
      const vw = document.documentElement.clientWidth
      if (vw !== width) {
        width = vw
        split()
        // new lines: the motion is made again for them, whatever the measures
        built = []
      }
      // the demo's photo lands on the Zakofy banner at this scroll (its flight says where)
      const landAt = Number(origin?.dataset.landAt ?? Number.NaN)

      // everything is read with every sticky element let go: a stuck one reports where it stands,
      // not where the page has it. Set back before the browser paints
      const sticky = stack
        ? [stack, ...stack.querySelectorAll<HTMLElement>('*')].filter(
            (e) => getComputedStyle(e).position === 'sticky'
          )
        : []
      // let go fully: a relative element is still shifted by its top, so that goes too
      const held = sticky.map((e) => [e, e.style.position, e.style.top, e.style.bottom] as const)
      for (const e of sticky)
        Object.assign(e.style, { position: 'relative', top: 'auto', bottom: 'auto' })

      const plan: [Element, Keyframe[], number, number][] = []
      const rise = (el: HTMLElement, from: number, to: number, easing = SETTLE) =>
        plan.push([
          el,
          [{ transform: 'translateY(105%)', easing }, { transform: 'translateY(0%)' }],
          from,
          to,
        ])

      // lines: each rises as it comes up the screen; headings take longer, answers come later
      let firstOrigin = Number.NaN
      for (const s of sections)
        for (const win of s.querySelectorAll<HTMLElement>('.apx-line')) {
          const inner = win.firstElementChild as HTMLElement
          const y = pageTop(win)
          if (win.closest('dd')) {
            plan.push([
              inner,
              [
                { clipPath: 'inset(0 100% 0 0)', easing: 'cubic-bezier(0.45, 0, 0.2, 1)' },
                { clipPath: 'inset(0 -1px 0 0)' },
              ],
              y - vh * 0.88,
              y - vh * 0.6,
            ])
            continue
          }
          const head = !!win.closest('h2, h3')
          let from = y - vh * 0.97
          let to = y - vh * (head ? 0.7 : 0.8)
          if (win.closest('dt')) to = y - vh * 0.84
          if (win.closest('.apx-origin__text') && Number.isFinite(landAt)) {
            // the Zakofy text rises once the photo is down, line after line
            if (Number.isNaN(firstOrigin)) firstOrigin = y
            const after = landAt - vh * 0.12 + (y - firstOrigin) * 0.35
            if (after > from) {
              to += after - from
              from = after
            }
          }
          rise(inner, from, to)
        }

      // rules under each decision draw from the left
      for (const el of document.querySelectorAll<HTMLElement>('.apx-dec .apx-rule')) {
        const y = pageTop(el)
        plan.push([
          el,
          [{ transform: 'scaleX(0)', easing: SETTLE }, { transform: 'scaleX(1)' }],
          y - vh * 0.95,
          y - vh * 0.55,
        ])
      }

      // pictures open from a tall crop, the focal strip first
      for (const el of document.querySelectorAll<HTMLElement>('[data-reveal] [data-crop]')) {
        const y = pageTop(el)
        const r = el.offsetWidth / (el.offsetHeight || 1)
        const side = `${Math.max(0, ((1 - CROP / r) / 2) * 100).toFixed(2)}%`
        const closed = `inset(0% ${side} 0% ${side})`
        let from = y - vh * 0.9
        let to = y - vh * 0.35
        if (el.closest('#zakofy') && Number.isFinite(landAt) && landAt > from) {
          to += landAt - from
          from = landAt
        }
        plan.push([
          el,
          [
            { offset: 0, clipPath: closed },
            { offset: 0.22, clipPath: closed, easing: OPEN },
            { offset: 1, clipPath: 'inset(0% 0% 0% 0%)' },
          ],
          from,
          to,
        ])
      }

      // the decisions at work: each scene plays over its own pass up the screen, its parts in turn
      const seg = (
        a: number,
        b: number,
        k0: Keyframe,
        k1: Keyframe,
        easing = SETTLE
      ): Keyframe[] => [
        { offset: 0, ...k0 },
        { offset: a, ...k0, easing },
        { offset: b, ...k1 },
        { offset: 1, ...k1 },
      ]
      const sceneOf = new Map<Element, [number, number]>()
      counts = []
      for (const scene of document.querySelectorAll<HTMLElement>('[data-scene]')) {
        const y = pageTop(scene)
        const from = y - vh * 0.7
        const to = Math.max(from + vh * 0.6, y + scene.offsetHeight - vh * 0.3)
        sceneOf.set(scene, [from, to])
        const parts = (n: string) => [...scene.querySelectorAll<HTMLElement>(`[data-part="${n}"]`)]
        const go = (el: HTMLElement | undefined, k: Keyframe[]) => {
          if (el) plan.push([el, k, from, to])
        }
        const show = scene.closest('.apx-dec__show, .apx-graph')
        if (scene.dataset.scene === 'focal') {
          // the editor's point, then Payload's crop, then the page's card: placed with 0.1.0's 30 it
          // cuts him off; counted again to 12.5 it brings him back
          go(
            parts('cross')[0],
            seg(0.02, 0.12, { transform: 'scale(0)' }, { transform: 'scale(1)' }, POP)
          )
          go(
            parts('out')[0],
            seg(0.14, 0.34, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }, OPEN)
          )
          go(
            parts('frame')[0],
            seg(0.14, 0.34, { transform: 'scaleX(1.25)' }, { transform: 'scaleX(1)' }, OPEN)
          )
          go(
            parts('card')[0],
            seg(
              0.36,
              0.5,
              { clipPath: 'inset(0% 0% 0% 100%)' },
              { clipPath: 'inset(0% 0% 0% 0%)' },
              SETTLE
            )
          )
          // the card shows .42 of the crop's .8 (in the square's sides): focalX f slides the photo
          // .38 f of the square, which is 21.375% f of the photo's own width; linear, as the count
          const at = (f: number) => ({ transform: `translateX(${(-21.375 * f).toFixed(3)}%)` })
          go(parts('crop')[0], seg(0.55, 0.85, at(0.3), at(0.125), 'linear'))
          // the page's point: drops in with the card, then travels as the number is counted again,
          // on the photo from 20 + .8 * 30 = 44% to 30% (him), in the card from 30% to 12.5%
          const pin = (x0: number, x1: number): Keyframe[] => [
            { offset: 0, transform: `translateX(${x0}%) scaleY(0)` },
            { offset: 0.42, transform: `translateX(${x0}%) scaleY(0)`, easing: SETTLE },
            { offset: 0.5, transform: `translateX(${x0}%) scaleY(1)` },
            { offset: 0.55, transform: `translateX(${x0}%) scaleY(1)`, easing: 'linear' },
            { offset: 0.85, transform: `translateX(${x1}%) scaleY(1)` },
            { offset: 1, transform: `translateX(${x1}%) scaleY(1)` },
          ]
          go(parts('pin')[0], pin(44, 30))
          go(parts('pin-card')[0], pin(30, 12.5))
          const n = scene.querySelector<HTMLElement>('[data-count]')
          if (n) {
            const [v0, v1] = (n.dataset.count ?? '').split(':').map(Number)
            counts.push({ el: n, from, to, a: 0.55, b: 0.85, v: [v0, v1] })
          }
          // the code's line for what the card shows: 0.1.0's number, then 0.2.0's as the count starts
          const pre = show?.querySelector<HTMLElement>('pre')
          const mark = show?.querySelector<HTMLElement>('[data-mark]')
          if (pre && mark) {
            const cs = getComputedStyle(pre)
            const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2
            const [l0, l1] = (mark.dataset.mark ?? '1:2').split(':').map(Number)
            const top = pre.offsetTop + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop)
            Object.assign(mark.style, { top: `${top + l0 * lh}px`, height: `${lh}px` })
            plan.push([
              mark,
              [
                { offset: 0, transform: 'translateY(0px) scaleX(0)' },
                { offset: 0.36, transform: 'translateY(0px) scaleX(0)', easing: SETTLE },
                { offset: 0.42, transform: 'translateY(0px) scaleX(1)' },
                { offset: 0.55, transform: 'translateY(0px) scaleX(1)', easing: OPEN },
                {
                  offset: 0.6,
                  transform: `translateY(${((l1 - l0) * lh).toFixed(1)}px) scaleX(1)`,
                },
                { offset: 1, transform: `translateY(${((l1 - l0) * lh).toFixed(1)}px) scaleX(1)` },
              ],
              // stacked on a phone the code is below the scene: it gets its own stretch of scroll
              wide ? from : pageTop(pre) - vh * 0.5,
              wide ? to : pageTop(pre) + vh * 0.1,
            ])
          }
        } else if (scene.dataset.scene === 'zone') {
          // the title grows a line at a time, the band with it, and the photo moves up under it
          const grow = scene.offsetHeight * 0.18
          go(
            parts('photo')[0],
            seg(0.2, 0.8, { transform: 'translateY(0%)' }, { transform: 'translateY(-10%)' })
          )
          go(
            parts('solid')[0],
            seg(0.2, 0.8, { clipPath: 'inset(45% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' })
          )
          go(
            parts('label')[0],
            seg(
              0.2,
              0.8,
              { transform: `translateY(${grow.toFixed(1)}px)` },
              { transform: 'translateY(0px)' }
            )
          )
          const [, l2, l3] = parts('line')
          go(l2, seg(0.25, 0.45, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }))
          go(l3, seg(0.55, 0.75, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }))
        } else if (scene.dataset.scene === 'imports') {
          // the wall first; then the source stops at it, the field component gets through, the
          // built files stop at it; each test is ticked as its line ends
          go(
            parts('wall')[0],
            seg(0.02, 0.15, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' })
          )
          const [src, dist, field] = parts('drop')
          const ticks = [...(show?.querySelectorAll<HTMLElement>('[data-tick]') ?? [])]
          const steps: [HTMLElement | undefined, number, number][] = [
            [src, 0.15, 0.38],
            [field, 0.4, 0.62],
            [dist, 0.65, 0.88],
          ]
          steps.forEach(([drop, a, b], i) => {
            go(drop, seg(a, b, { transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, 'linear'))
            go(
              ticks[i],
              seg(
                b,
                Math.min(1, b + 0.06),
                { transform: 'scale(0)' },
                { transform: 'scale(1)' },
                POP
              )
            )
          })
        }
      }

      // code types as the page goes; blocks in one row type one after another, in reading order;
      // code beside a scene types in the scene's first part, before the scene points at its lines
      const after = new Map<Element, number>()
      for (const [el, t] of typers) {
        const row = el.closest('article, section') ?? el
        const y = pageTop(el)
        const total = t.marks.length - 1
        const scene = el.closest('.apx-dec__show')?.querySelector('[data-scene]')
        // side by side only when wide; stacked on a phone the code comes after the scene
        const pass = scene && wide ? sceneOf.get(scene) : undefined
        if (pass) {
          t.from = pass[0]
          t.to = pass[0] + (pass[1] - pass[0]) * 0.15
          after.set(row, t.to)
          continue
        }
        const from = Math.max(y - vh * 0.85, after.get(row) ?? -Infinity)
        t.from = from
        t.to = from + Math.min(vh * 0.5, Math.max(vh * 0.2, total * 1.1))
        after.set(row, t.to)
        // the copy button fills with ink right after its command
        const button = el.closest('.apx-cmd')?.querySelector('button')
        if (button) {
          // the ink runs across the button's own width; its label turns paper as the ink passes it
          const w = `inset ${button.offsetWidth}px 0 0 0 var(--sys-ink)`
          plan.push([
            button,
            [
              { offset: 0, boxShadow: 'inset 0px 0 0 0 var(--sys-ink)' },
              { offset: 0.98, boxShadow: w },
              // and past it at the end, so a wider label ("copied") is still inked
              { offset: 1, boxShadow: 'inset 16rem 0 0 0 var(--sys-ink)' },
            ],
            t.to,
            t.to + vh * 0.08,
          ])
          plan.push([
            button,
            [
              { offset: 0, color: 'var(--sys-ink)' },
              { offset: 0.45, color: 'var(--sys-ink)' },
              { offset: 0.55, color: 'var(--sys-paper)' },
              { offset: 1, color: 'var(--sys-paper)' },
            ],
            t.to,
            t.to + vh * 0.08,
          ])
        }
      }

      // the release timeline: the line runs down, each release comes in where the line reaches it
      const list = document.querySelector<HTMLElement>('.apx-rel__list')
      const axis = list?.querySelector<HTMLElement>('.apx-rel__axis')
      if (list && axis) {
        const y0 = pageTop(list)
        const h = list.offsetHeight || 1
        const a = y0 - vh * 0.85
        const b = y0 + h - vh * 0.55
        plan.push([axis, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], a, b])
        for (const li of list.querySelectorAll<HTMLElement>('li')) {
          const reach = a + ((pageTop(li) - y0 + 14) / h) * (b - a)
          const dot = li.querySelector<HTMLElement>('.apx-rel__dot')
          const rule = li.querySelector<HTMLElement>('.apx-rel__rule')
          if (dot)
            plan.push([
              dot,
              [{ transform: 'scale(0)', easing: POP }, { transform: 'scale(1)' }],
              reach,
              reach + vh * 0.06,
            ])
          if (rule)
            plan.push([
              rule,
              [{ transform: 'scaleX(0)', easing: SETTLE }, { transform: 'scaleX(1)' }],
              reach,
              reach + vh * 0.25,
            ])
          ;[...li.children]
            .filter((k): k is HTMLElement => !k.hasAttribute('aria-hidden'))
            .forEach((k, c) =>
              plan.push([
                k,
                [
                  { transform: 'translateX(-1.25rem)', clipPath: 'inset(0 100% 0 0)', easing: POP },
                  { transform: 'translateX(0rem)', clipPath: 'inset(0 -1px 0 0)' },
                ],
                reach + c * vh * 0.025,
                reach + c * vh * 0.025 + vh * 0.09,
              ])
            )
        }
      }

      // contact: a crop frame drawn round the whole block closes onto the address, as a crop closes
      // onto its subject, and a focal cross lands on its @; the line, the address's three parts, the
      // actions, then the ways in (a rule first, then the label, then the handle) and the footer
      if (ct && ctMain && addr && ctParts.length === 3) {
        const ay = pageTop(addr)
        const from = ay - vh * 0.95
        const to = ay - vh * 0.38
        const at = (a: number, b: number) =>
          [from + (to - from) * a, from + (to - from) * b] as const
        const box = ctMain.getBoundingClientRect()
        const W = ctMain.offsetWidth
        const H = ctMain.offsetHeight
        // the address's letters, not its inline box (which the font's tall metrics stretch): the masks
        // are never moved, so their boxes less their padding are the parts as they stand at rest
        const masks = ctParts.map((part) => part.parentElement as HTMLElement)
        const em = parseFloat(getComputedStyle(addr).fontSize)
        // all three parts: on a phone the domain has a line of its own
        const rects = masks.map((m) => m.getBoundingClientRect())
        const left = Math.min(...rects.map((q) => q.left)) + em * 0.04
        const right = Math.max(...rects.map((q) => q.right)) - em * 0.04
        const top0 = Math.min(...rects.map((q) => q.top)) + em * 0.1
        // down to the underline and the tails of @ and y, which hang below it
        const bottom0 = Math.max(...rects.map((q) => q.bottom)) - em * 0.22
        const r = { left, top: top0, width: right - left, height: bottom0 - top0 }
        const pad = Math.max(8, em * 0.14)
        const ex = r.left - box.left - pad
        const ey = r.top - box.top - pad
        const ew = r.width + pad * 2
        const eh = r.height + pad * 2
        const line = 2
        // the frame starts a little outside the block, so its edges never cross its words
        const o = Math.min(24, Math.max(12, em * 0.2))
        const sx = -o
        const sy = -o
        const sw = W + o * 2
        const sh = H + o * 2
        const place: Record<string, Partial<CSSStyleDeclaration>> = {
          t: { left: `${sx}px`, top: `${sy}px`, width: `${sw}px`, height: `${line}px` },
          b: { left: `${sx}px`, top: `${sy + sh - line}px`, width: `${sw}px`, height: `${line}px` },
          l: { left: `${sx}px`, top: `${sy}px`, width: `${line}px`, height: `${sh}px` },
          r: { left: `${sx + sw - line}px`, top: `${sy}px`, width: `${line}px`, height: `${sh}px` },
        }
        const end: Record<string, string> = {
          t: `translate(${ex - sx}px, ${ey - sy}px) scale(${ew / sw}, 1)`,
          b: `translate(${ex - sx}px, ${ey + eh - sy - sh}px) scale(${ew / sw}, 1)`,
          l: `translate(${ex - sx}px, ${ey - sy}px) scale(1, ${eh / sh})`,
          r: `translate(${ex + ew - sx - sw}px, ${ey - sy}px) scale(1, ${eh / sh})`,
        }
        const sides = ['t', 'r', 'b', 'l']
        edges.forEach((e, i) => {
          const side = sides[i]
          Object.assign(e.style, place[side])
          const long = side === 't' || side === 'b' ? 'scale(0, 1)' : 'scale(1, 0)'
          const [a, b] = at(0, 1)
          plan.push([
            e,
            [
              { offset: 0, transform: `translate(0px, 0px) ${long}` },
              { offset: 0.04 + i * 0.03, transform: `translate(0px, 0px) ${long}`, easing: SETTLE },
              { offset: 0.2 + i * 0.03, transform: 'translate(0px, 0px) scale(1, 1)' },
              { offset: 0.32, transform: 'translate(0px, 0px) scale(1, 1)', easing: OPEN },
              { offset: 0.72, transform: end[side] },
              { offset: 1, transform: end[side] },
            ],
            a,
            b,
          ])
        })
        const atSign = masks[1].getBoundingClientRect()
        if (atSign) {
          Object.assign(ctCross.style, {
            left: `${atSign.left - box.left + atSign.width / 2}px`,
            // the middle of the @'s own line, not of the whole address
            top: `${atSign.top + em * 0.1 - box.top + (atSign.height - em * 0.6) * 0.55}px`,
          })
          const [a, b] = at(0, 1)
          plan.push([
            ctCross,
            seg(0.7, 0.8, { transform: 'scale(0)' }, { transform: 'scale(1)' }, POP),
            a,
            b,
          ])
        }
        ct.querySelectorAll<HTMLElement>('.ct-word > span').forEach((w, i) => {
          const [a, b] = at(0.02 + i * 0.04, 0.22 + i * 0.04)
          plan.push([
            w,
            [{ transform: 'translateY(110%)', easing: SETTLE }, { transform: 'translateY(0%)' }],
            a,
            b,
          ])
        })
        ;[
          [0.26, 0.46],
          [0.36, 0.52],
          [0.42, 0.62],
        ].forEach(([p0, p1], i) => {
          const [a, b] = at(p0, p1)
          plan.push([
            ctParts[i],
            [
              { transform: 'translateY(calc(105% + 0.5em))', easing: SETTLE },
              { transform: 'translateY(calc(0% + 0em))' },
            ],
            a,
            b,
          ])
        })
        ;[...(ct.querySelector('.ct-row')?.children ?? [])]
          .filter(
            (k): k is HTMLElement => k instanceof HTMLElement && !k.classList.contains('sr-only')
          )
          .forEach((k, i) => {
            const [a, b] = at(0.6 + i * 0.07, 0.76 + i * 0.07)
            plan.push([
              k,
              [
                { clipPath: 'inset(-2px 100% -2px 0)', easing: SETTLE },
                { clipPath: 'inset(-2px -2px -2px 0)' },
              ],
              a,
              b,
            ])
          })
        // the ways in come in as they reach the screen, one after another
        const ways = ct.querySelector<HTMLElement>('.ct-ways')
        if (ways) {
          const wy = pageTop(ways)
          const wa = Math.max(wy - vh * 0.98, from + (to - from) * 0.5)
          const wb = Math.max(wy - vh * 0.6, wa + vh * 0.2)
          ;[...ways.querySelectorAll<HTMLElement>('li')].forEach((li, i) => {
            const t0 = wa + (wb - wa) * i * 0.14
            const len = (wb - wa) * 0.5
            const rule = ctRules[i]
            if (rule)
              plan.push([
                rule,
                [{ transform: 'scaleX(0)', easing: SETTLE }, { transform: 'scaleX(1)' }],
                t0,
                t0 + len,
              ])
            const k = li.querySelector<HTMLElement>('.ct-k')
            const v = li.querySelector<HTMLElement>('.ct-v')
            if (k)
              plan.push([
                k,
                [
                  { clipPath: 'inset(-2px 100% -2px 0)', easing: SETTLE },
                  { clipPath: 'inset(-2px -2px -2px 0)' },
                ],
                t0 + len * 0.3,
                t0 + len * 0.9,
              ])
            if (v)
              plan.push([
                v,
                [
                  {
                    transform: 'translateY(0.6em)',
                    clipPath: 'inset(-0.2em 100% -0.3em 0)',
                    easing: SETTLE,
                  },
                  { transform: 'translateY(0em)', clipPath: 'inset(-0.2em -0.4em -0.3em 0)' },
                ],
                t0 + len * 0.5,
                t0 + len * 1.2,
              ])
          })
        }
        const foot = ct.querySelector<HTMLElement>('.ct-foot')
        if (foot) {
          const fy = pageTop(foot)
          ;[...foot.children].forEach((k, i) => {
            const a = fy - vh + i * vh * 0.02
            plan.push([
              k,
              [
                { clipPath: 'inset(-2px 100% -2px 0)', easing: SETTLE },
                { clipPath: 'inset(-2px -2px -2px 0)' },
              ],
              a,
              a + vh * 0.08,
            ])
          })
        }
      }

      // deeper things lag the page, with a mouse or trackpad only
      const deep = fine ? [...document.querySelectorAll<HTMLElement>('[data-depth]')] : []
      for (const el of deep) {
        const y = pageTop(el)
        const d = (parseFloat(el.dataset.depth ?? '0') * vh) / 2
        plan.push([
          el,
          [
            { transform: `translateY(${d.toFixed(1)}px)` },
            { transform: `translateY(${(-d).toFixed(1)}px)` },
          ],
          y - vh,
          y + el.offsetHeight,
        ])
      }

      for (const [e, position, top, bottom] of held)
        Object.assign(e.style, { position, top, bottom })
      // a sheet stands from where its bottom meets the screen's bottom
      for (const el of document.querySelectorAll<HTMLElement>('[data-sheet]'))
        el.style.top = `${Math.min(0, Math.round(vh - el.offsetHeight))}px`

      const key = [vh, vw, document.body.scrollHeight, Number.isFinite(landAt) ? landAt : -1]
      if (key.length === built.length && key.every((v, i) => Math.abs(v - built[i]) <= 1.5)) {
        sync()
        return
      }
      built = key

      const old = anims
      anims = plan.map(([el, k, from, to]) => play(el, k, from, to))
      typed.clear()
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
      const y = window.scrollY
      for (const a of anims) {
        if (!a.range) continue
        const [from, to] = a.range
        a.currentTime = ((y - from) / (to - from)) * 1000
      }
      for (const n of counts) {
        const p = (y - n.from) / (n.to - n.from)
        const q = Math.min(1, Math.max(0, (p - n.a) / (n.b - n.a)))
        const v = n.v[0] + (n.v[1] - n.v[0]) * q
        const s = String(Math.round(v * 10) / 10)
        if (n.el.textContent !== s) n.el.textContent = s
      }
      // typing is text, not a place: the scroll says how much of it is written
      for (const [el, t] of typers) {
        // not measured yet: left as React wrote it
        if (!Number.isFinite(t.from)) continue
        const p = Math.min(1, Math.max(0, (y - t.from) / (t.to - t.from)))
        show(el, t, Math.round(p * (t.marks.length - 1)))
        el.toggleAttribute('data-typing', p > 0 && p < 1)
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
    // the flight says where it lands once it is built, and again when its measures change
    const landing = new MutationObserver(later)
    if (origin) landing.observe(origin, { attributes: true, attributeFilter: ['data-land-at'] })
    later()
    void document.fonts?.ready.then(() => {
      // lines depend on the font: lay them out again once it is in
      width = 0
      built = []
      later()
    })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      dead = true
      watch.disconnect()
      landing.disconnect()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      anims.forEach((a) => a.cancel())
      retired.forEach((a) => a.cancel())
      for (const el of typers.keys()) el.removeAttribute('data-typing')
      for (const n of counts) n.el.textContent = n.el.dataset.count?.split(':')[1] ?? ''
      for (const [el, kept] of nodes) el.replaceChildren(...kept)
      for (const el of document.querySelectorAll<HTMLElement>('[data-sheet]')) el.style.top = ''
    }
  }, [])

  return null
}
