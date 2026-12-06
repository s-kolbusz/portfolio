'use client'

import { useEffect } from 'react'

import { screenH } from '@/components/agents/screen'

type Ranged = Animation & { range?: [number, number] }

const SETTLE = 'cubic-bezier(0.16, 1, 0.3, 1)'
const OPEN = 'cubic-bezier(0.7, 0, 0.2, 1)'
const GLIDE = 'cubic-bezier(0.32, 0, 0.22, 1)'

/**
 * Scroll-bound motion engine for /ready2order.
 * Every motion is attached to one shared ScrollTimeline (with paused WAAPI + scrollY fallback),
 * advances forward going down and reverses going up, never runs a timer on trigger, and assigns
 * at most one scroll animation per property per element (Safari iPad rule).
 *
 * Normalized theater progress timing table (`0.00 -> 1.00` over `.r2op-theater` scroll span):
 * - `0.000 -> 0.065` Opening: receipt paper unrolls out of mini POS thermal slit
 * - `0.075 -> 0.195` T1: blue slit rails extend across viewport width and split vertically into Constraint
 * - `0.210 -> 0.305` S2 Constraint: hardware bottleneck lines, bundle slot, and narrow channel settle
 * - `0.315 -> 0.405` T2: bundle slab swells from constraint slot outward to full Bundle scene
 * - `0.420 -> 0.675` S3 Bundle -50%: 4 reduction cuts (`0.42..0.675`) + synced counter `100% -> 50%`
 * - `0.695 -> 0.775` T3: vertical 3px thermal print-head beam wipes Bundle left-to-right into CashBook
 * - `0.780 -> 0.855` S4 CashBook: thermal print-head sweeps across all 4 ledger rows + paragraphs
 * - `0.885 -> 0.955` T4 -> S5 Team: CashBook tears upward (`-102%`) to uncover Team progression rows
 */
export function Ready2orderMotion() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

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

    const pageTop = (el: HTMLElement) => {
      let y = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
        y += e.offsetTop
      return y
    }

    // Transform-free rect inside `ancestor` so entry animations like `sp-swell` never skew measurements
    const boxIn = (el: HTMLElement, ancestor: HTMLElement) => {
      let x = 0
      let y = 0
      for (
        let e: HTMLElement | null = el;
        e && e !== ancestor;
        e = e.offsetParent as HTMLElement | null
      ) {
        x += e.offsetLeft
        y += e.offsetTop
        const p = e.offsetParent as HTMLElement | null
        if (p && p !== ancestor) {
          x += p.clientLeft
          y += p.clientTop
        }
      }
      return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight }
    }

    const seg = (a: number, b: number, k0: Keyframe, k1: Keyframe, easing = SETTLE): Keyframe[] => [
      { offset: 0, ...k0 },
      { offset: a, ...k0, easing },
      { offset: b, ...k1 },
      { offset: 1, ...k1 },
    ]

    // DarkBar evaluates the pinned theater stage dynamically instead of stacked hidden layers
    const layerMeta = [...document.querySelectorAll<HTMLElement>('[data-r2o-layer]')].map((el) => ({
      el,
      hadDark: el.hasAttribute('data-dark'),
      hadPaper: el.hasAttribute('data-paper-plate'),
    }))
    for (const { el } of layerMeta) {
      el.removeAttribute('data-dark')
      el.removeAttribute('data-paper-plate')
    }

    // Split plain text blocks inside `[data-reveal]` into line masks; preserve React nodes on cleanup
    const TEXT = 'h2, h3, p'
    const revealSections = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    const found = [...document.querySelectorAll<HTMLElement>(`[data-reveal] :is(${TEXT})`)].filter(
      (el) => !el.parentElement?.closest(TEXT)
    )
    const texts = new Map<HTMLElement, string>()
    const nodes = new Map<HTMLElement, Node[]>()
    for (const el of found) {
      nodes.set(el, [...el.childNodes])
      if (!el.children.length) texts.set(el, el.textContent ?? '')
    }
    const framed = (content: Node[]) => {
      const win = document.createElement('span')
      win.className = 'r2op-line'
      const inner = document.createElement('span')
      inner.className = 'r2op-line__in'
      inner.append(...content)
      win.append(inner)
      return win
    }
    for (const el of found) if (!texts.has(el)) el.replaceChildren(framed(nodes.get(el)!))

    // Contact block: split email address into three masked parts + add hairline rules over ways in
    const mk = (cls: string) => {
      const e = document.createElement('span')
      e.className = cls
      return e
    }
    const ct = document.querySelector<HTMLElement>('.r2op .ct')
    const ctMain = ct?.querySelector<HTMLElement>('.ct-main')
    const addr = ct?.querySelector<HTMLElement>('.ct-addr')
    const ctParts: HTMLElement[] = []
    const ctRules: HTMLElement[] = []
    if (ct && ctMain && addr) {
      nodes.set(addr, [...addr.childNodes])
      const groups: Node[][] = [[], [], []]
      let g = 0
      for (const n of [...addr.childNodes]) {
        if (n instanceof HTMLElement && n.classList.contains('ct-at')) g = 1
        if (n instanceof HTMLElement && n.classList.contains('ct-dom')) g = 2
        groups[g].push(n)
      }
      addr.replaceChildren(
        ...groups.map((kids) => {
          const m = mk('r2op-ct-m')
          const part = mk('r2op-ct-p')
          part.append(...kids)
          m.append(part)
          ctParts.push(part)
          return m
        })
      )
      for (const li of ct.querySelectorAll<HTMLElement>('.ct-ways li')) {
        nodes.set(li, [...li.childNodes])
        const rule = mk('r2op-ct-rule')
        rule.setAttribute('aria-hidden', 'true')
        li.prepend(rule)
        ctRules.push(rule)
      }
    }

    let width = 0
    const split = () => {
      for (const [el, text] of texts) {
        el.textContent = ''
        const words = text.split(/[ \t\r\n]+/).filter(Boolean)
        const spans = words.map((w, i) => {
          const s = document.createElement('span')
          s.textContent = i < words.length - 1 ? `${w} ` : w
          el.append(s)
          return s
        })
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

    const stage = document.querySelector<HTMLElement>('.r2op-theater__stage')
    const counterEl = document.querySelector<HTMLElement>('[data-bundle-counter]')
    let theaterRange: [number, number] | null = null

    let dead = false
    let built: number[] = []
    const root = document.querySelector<HTMLElement>('.r2op')
    const coarse = matchMedia('(pointer: coarse)').matches

    const build = () => {
      if (dead || !root) return
      const vh = screenH()
      const vw = document.documentElement.clientWidth
      if (vw !== width) {
        width = vw
        split()
        built = []
      }

      const plan: [Element, Keyframe[], number, number][] = []
      const theater = document.querySelector<HTMLElement>('.r2op-theater')

      if (theater && stage) {
        const sw = stage.clientWidth || vw
        const sh = stage.offsetHeight || vh
        const from = pageTop(theater)
        const to = Math.max(from + sh, from + theater.offsetHeight - sh)
        theaterRange = [from, to]

        // T1: Receipt feeds out of slit (0..0.065), blue slit extends horizontally (0.075..0.115),
        // then splits open vertically like thermal paper unrolling out of the printer lip (0.115..0.195)
        const receiptPaper = stage.querySelector<HTMLElement>('.r2op-roll__paper')
        const rollSlit = stage.querySelector<HTMLElement>('.r2op-roll__slit')
        const t1Top = stage.querySelector<HTMLElement>('.r2op-t1-top')
        const t1Bot = stage.querySelector<HTMLElement>('.r2op-t1-bot')
        const s2 = stage.querySelector<HTMLElement>('.r2op-s2')
        if (receiptPaper) {
          const pBox = boxIn(receiptPaper, stage)
          const slitBox = rollSlit ? boxIn(rollSlit, stage) : null
          const feedStartY = Math.round(pBox.height * 0.58)
          plan.push([
            receiptPaper,
            [
              { offset: 0, transform: `translateY(${feedStartY}px)`, easing: SETTLE },
              { offset: 0.065, transform: 'translateY(0px)' },
              { offset: 1, transform: 'translateY(0px)' },
            ],
            from,
            to,
          ])

          const slitY = Math.max(
            0,
            Math.min(sh - 3, slitBox ? slitBox.top : pBox.top + pBox.height)
          )
          const slitLeft = Math.max(0, slitBox ? slitBox.left : pBox.left)
          const slitRight = Math.max(
            0,
            sw - (slitBox ? slitBox.left + slitBox.width : pBox.left + pBox.width)
          )
          const slitClip = `inset(0px ${slitRight.toFixed(1)}px 0px ${slitLeft.toFixed(1)}px)`

          if (t1Top) {
            plan.push([
              t1Top,
              [
                {
                  offset: 0,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: slitClip,
                  opacity: 0,
                },
                {
                  offset: 0.072,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: slitClip,
                  opacity: 0,
                },
                {
                  offset: 0.075,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: slitClip,
                  opacity: 1,
                  easing: GLIDE,
                },
                {
                  offset: 0.115,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 1,
                  easing: GLIDE,
                },
                {
                  offset: 0.195,
                  transform: 'translateY(0px)',
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 1,
                },
                {
                  offset: 0.2,
                  transform: 'translateY(-4px)',
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 0,
                },
                {
                  offset: 1,
                  transform: 'translateY(-4px)',
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 0,
                },
              ],
              from,
              to,
            ])
          }

          if (t1Bot) {
            const botY = Math.max(0, sh - 3)
            plan.push([
              t1Bot,
              [
                {
                  offset: 0,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: slitClip,
                  opacity: 0,
                },
                {
                  offset: 0.072,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: slitClip,
                  opacity: 0,
                },
                {
                  offset: 0.075,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: slitClip,
                  opacity: 1,
                  easing: GLIDE,
                },
                {
                  offset: 0.115,
                  transform: `translateY(${slitY.toFixed(1)}px)`,
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 1,
                  easing: GLIDE,
                },
                {
                  offset: 0.195,
                  transform: `translateY(${botY.toFixed(1)}px)`,
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 1,
                },
                {
                  offset: 0.2,
                  transform: `translateY(${(sh + 2).toFixed(1)}px)`,
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 0,
                },
                {
                  offset: 1,
                  transform: `translateY(${(sh + 2).toFixed(1)}px)`,
                  clipPath: 'inset(0px 0px 0px 0px)',
                  opacity: 0,
                },
              ],
              from,
              to,
            ])
          }

          if (s2) {
            const closedBot = Math.max(0, sh - slitY)
            const s2Closed = `inset(${slitY.toFixed(1)}px 0px ${closedBot.toFixed(1)}px 0px)`
            plan.push([
              s2,
              [
                { offset: 0, clipPath: s2Closed },
                { offset: 0.115, clipPath: s2Closed, easing: GLIDE },
                { offset: 0.195, clipPath: 'inset(0px 0px 0px 0px)' },
                { offset: 1, clipPath: 'inset(0px 0px 0px 0px)' },
              ],
              from,
              to,
            ])
          }
        }

        // Act I (#constraint) reveals + bottleneck diagram unfold calmly after vertical slit parts (0.175+)
        const constraintSection = revealSections.find((s) => s.dataset.reveal === 'constraint')
        if (constraintSection) {
          const wins = [...constraintSection.querySelectorAll<HTMLElement>('.r2op-line')]
          wins.forEach((win, i) => {
            const inner = win.firstElementChild as HTMLElement
            const ratio = wins.length > 1 ? i / (wins.length - 1) : 0
            const t0 = 0.175 + ratio * 0.04
            plan.push([
              inner,
              seg(
                t0,
                t0 + 0.042,
                { transform: 'translateY(105%)' },
                { transform: 'translateY(0%)' }
              ),
              from,
              to,
            ])
          })
        }

        const neck = stage.querySelector<HTMLElement>('[data-neck]')
        if (neck) {
          plan.push([
            neck,
            seg(0.195, 0.235, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 -2px 0 0)' }),
            from,
            to,
          ])
          const bundleBlock = neck.querySelector<HTMLElement>('.r2op-neck__bundle')
          const walls = neck.querySelectorAll<HTMLElement>('.r2op-neck__wall')
          const screen = neck.querySelector<HTMLElement>('.r2op-neck__screen')
          if (bundleBlock)
            plan.push([
              bundleBlock,
              seg(0.205, 0.255, { transform: 'scaleX(0.35)' }, { transform: 'scaleX(1)' }),
              from,
              to,
            ])
          walls.forEach((wall) =>
            plan.push([
              wall,
              seg(0.22, 0.27, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }, OPEN),
              from,
              to,
            ])
          )
          if (screen)
            plan.push([
              screen,
              seg(
                0.245,
                0.285,
                { clipPath: 'inset(0 100% 0 0)' },
                { clipPath: 'inset(0 -2px 0 0)' }
              ),
              from,
              to,
            ])
        }

        // T2: Dark monolithic bundle block grows from its diagram slot into full-screen Bundle Lab (#bundle)
        const s3 = stage.querySelector<HTMLElement>('.r2op-s3')
        const bundleSlot = stage.querySelector<HTMLElement>('.r2op-neck__bundle-slot')
        if (s3 && bundleSlot) {
          const bBox = boxIn(bundleSlot, stage)
          const bTop = Math.max(0, bBox.top)
          const bRight = Math.max(0, sw - (bBox.left + bBox.width))
          const bBot = Math.max(0, sh - (bBox.top + bBox.height))
          const bLeft = Math.max(0, bBox.left)
          const bRightAtLeft = Math.max(0, sw - bLeft)
          const t2Zero = `inset(${bTop.toFixed(1)}px ${bRightAtLeft.toFixed(1)}px ${bBot.toFixed(1)}px ${bLeft.toFixed(1)}px)`
          const t2Box = `inset(${bTop.toFixed(1)}px ${bRight.toFixed(1)}px ${bBot.toFixed(1)}px ${bLeft.toFixed(1)}px)`
          plan.push([
            s3,
            [
              { offset: 0, clipPath: t2Zero },
              { offset: 0.308, clipPath: t2Zero },
              { offset: 0.315, clipPath: t2Box, easing: GLIDE },
              { offset: 0.405, clipPath: 'inset(0px 0px 0px 0px)' },
              { offset: 1, clipPath: 'inset(0px 0px 0px 0px)' },
            ],
            from,
            to,
          ])
        }

        // Act II (#bundle): interior appears calmly once ink fills stage, then 4 cuts play
        const bundleInner = stage.querySelector<HTMLElement>('.r2op-bundle__inner')
        if (bundleInner) {
          plan.push([
            bundleInner,
            seg(
              0.375,
              0.42,
              { opacity: 0, transform: 'scale(0.97)' },
              { opacity: 1, transform: 'scale(1)' }
            ),
            from,
            to,
          ])
        }

        const phone = matchMedia('(max-width: 700px)').matches
        const slab = stage.querySelector<HTMLElement>('.r2op-slab')
        const dropY = (slab?.offsetHeight ?? 72) + (phone ? 12 : 18)

        // Beat 1 (0.425..0.475): Webpack vertical cut at 50%
        const seam = stage.querySelector<HTMLElement>('.r2op-seam')
        if (seam)
          plan.push([
            seam,
            seg(0.425, 0.475, { transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }),
            from,
            to,
          ])

        // Beat 2 (0.48..0.54): Screens block drops cleanly below 50%..72%
        const screens = stage.querySelector<HTMLElement>('.r2op-seg--screens')
        const screensNote = stage.querySelector<HTMLElement>('.r2op-note--screens')
        if (screens)
          plan.push([
            screens,
            seg(
              0.48,
              0.54,
              { transform: 'translateY(0px)' },
              { transform: `translateY(${dropY}px)` },
              GLIDE
            ),
            from,
            to,
          ])
        if (screensNote)
          plan.push([
            screensNote,
            seg(0.515, 0.548, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 -2px 0 0)' }),
            from,
            to,
          ])

        // Beat 3 (0.545..0.605): Redux struck through & collapsed; Apollo note enters
        const strike = stage.querySelector<HTMLElement>('.r2op-seg__strike')
        const redux = stage.querySelector<HTMLElement>('.r2op-seg--redux')
        const apolloNote = stage.querySelector<HTMLElement>('.r2op-note--apollo')
        if (strike)
          plan.push([
            strike,
            seg(0.545, 0.575, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }),
            from,
            to,
          ])
        if (redux)
          plan.push([
            redux,
            [
              { offset: 0, transform: 'scaleY(1)', opacity: 1 },
              { offset: 0.57, transform: 'scaleY(1)', opacity: 1, easing: GLIDE },
              { offset: 0.605, transform: 'scaleY(0)', opacity: 0 },
              { offset: 1, transform: 'scaleY(0)', opacity: 0 },
            ],
            from,
            to,
          ])
        if (apolloNote)
          plan.push([
            apolloNote,
            seg(0.59, 0.62, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 -2px 0 0)' }),
            from,
            to,
          ])

        // Beat 4 (0.61..0.668): Dead code shears off; emerald 50% bracket draws above kept half
        const deadSeg = stage.querySelector<HTMLElement>('.r2op-seg--dead')
        const bracket = stage.querySelector<HTMLElement>('.r2op-bracket')
        if (deadSeg)
          plan.push([
            deadSeg,
            [
              { offset: 0, transform: 'scaleX(1)', opacity: 1 },
              { offset: 0.61, transform: 'scaleX(1)', opacity: 1, easing: GLIDE },
              { offset: 0.648, transform: 'scaleX(0)', opacity: 0 },
              { offset: 1, transform: 'scaleX(0)', opacity: 0 },
            ],
            from,
            to,
          ])
        if (bracket)
          plan.push([
            bracket,
            seg(0.635, 0.668, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 -2px 0 0)' }),
            from,
            to,
          ])

        stage.querySelectorAll<HTMLElement>('[data-tick]').forEach((tick, i) => {
          const t0 = 0.42 + i * 0.062
          plan.push([
            tick,
            seg(t0, t0 + 0.055, { transform: 'scaleX(0.18)' }, { transform: 'scaleX(1)' }),
            from,
            to,
          ])
        })

        const strip = stage.querySelector<HTMLElement>('.r2op-reel__strip')
        if (strip)
          plan.push([
            strip,
            [
              { offset: 0, transform: 'translateY(0%)' },
              { offset: 0.465, transform: 'translateY(0%)', easing: SETTLE },
              { offset: 0.485, transform: 'translateY(-25%)' },
              { offset: 0.53, transform: 'translateY(-25%)', easing: SETTLE },
              { offset: 0.55, transform: 'translateY(-50%)' },
              { offset: 0.595, transform: 'translateY(-50%)', easing: SETTLE },
              { offset: 0.615, transform: 'translateY(-75%)' },
              { offset: 1, transform: 'translateY(-75%)' },
            ],
            from,
            to,
          ])

        // T3 + T4: Blue thermal print-head beam wipes #cashbook left-to-right (0.695..0.775), then #cashbook tears up (0.885..0.955)
        const beam = stage.querySelector<HTMLElement>('.r2op-t3-beam')
        if (beam) {
          plan.push([
            beam,
            [
              { offset: 0, transform: 'translateX(-4px)', opacity: 0 },
              { offset: 0.69, transform: 'translateX(-4px)', opacity: 0 },
              { offset: 0.695, transform: 'translateX(-2px)', opacity: 1, easing: GLIDE },
              { offset: 0.775, transform: `translateX(${(sw - 1).toFixed(1)}px)`, opacity: 1 },
              { offset: 0.78, transform: `translateX(${(sw + 2).toFixed(1)}px)`, opacity: 0 },
              { offset: 1, transform: `translateX(${(sw + 2).toFixed(1)}px)`, opacity: 0 },
            ],
            from,
            to,
          ])
        }

        const s4 = stage.querySelector<HTMLElement>('.r2op-s4')
        if (s4) {
          plan.push([
            s4,
            [
              { offset: 0, clipPath: 'inset(0% 100% 0% 0%)', transform: 'translateY(0%)' },
              {
                offset: 0.695,
                clipPath: 'inset(0% 100% 0% 0%)',
                transform: 'translateY(0%)',
                easing: GLIDE,
              },
              { offset: 0.775, clipPath: 'inset(0% 0% 0% 0%)', transform: 'translateY(0%)' },
              {
                offset: 0.885,
                clipPath: 'inset(0% 0% 0% 0%)',
                transform: 'translateY(0%)',
                easing: GLIDE,
              },
              { offset: 0.955, clipPath: 'inset(0% 0% 0% 0%)', transform: 'translateY(-102%)' },
              { offset: 1, clipPath: 'inset(0% 0% 0% 0%)', transform: 'translateY(-102%)' },
            ],
            from,
            to,
          ])
        }

        // Act III (#cashbook) horizontal print head populates ledger rows calmly before read dwell & tear-off
        const slip = stage.querySelector<HTMLElement>('[data-slip]')
        if (slip) {
          const body = slip.querySelector<HTMLElement>('.r2op-slip__body')
          const headbar = slip.querySelector<HTMLElement>('.r2op-slip__headbar')
          if (body) {
            const bodyH = body.offsetHeight || 1
            if (headbar)
              plan.push([
                headbar,
                seg(
                  0.78,
                  0.85,
                  { transform: 'translateY(0px)', opacity: 1 },
                  { transform: `translateY(${bodyH}px)`, opacity: 0.25 },
                  'linear'
                ),
                from,
                to,
              ])
            const rows = [...body.querySelectorAll<HTMLElement>('.r2op-slip__row')]
            rows.forEach((row, i) => {
              const r0 = 0.78 + (i / Math.max(1, rows.length)) * 0.06
              const fromEl = row.querySelector<HTMLElement>('.r2op-slip__from')
              const wireEl = row.querySelector<HTMLElement>('.r2op-slip__wire')
              const toEl = row.querySelector<HTMLElement>('.r2op-slip__to')
              if (fromEl)
                plan.push([
                  fromEl,
                  seg(
                    r0,
                    r0 + 0.025,
                    { clipPath: 'inset(0 100% 0 0)' },
                    { clipPath: 'inset(0 -2px 0 0)' }
                  ),
                  from,
                  to,
                ])
              if (wireEl)
                plan.push([
                  wireEl,
                  seg(
                    r0 + 0.008,
                    r0 + 0.03,
                    { transform: 'scaleX(0)' },
                    { transform: 'scaleX(1)' },
                    GLIDE
                  ),
                  from,
                  to,
                ])
              if (toEl)
                plan.push([
                  toEl,
                  seg(
                    r0 + 0.012,
                    r0 + 0.036,
                    { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(35%)' },
                    { clipPath: 'inset(0 0 -4px 0)', transform: 'translateY(0%)' }
                  ),
                  from,
                  to,
                ])
            })
          }
        }

        // T4: s5 sits underneath s4 and unclips silently behind opaque s4 at 0.79..0.80 before s4 tears upward
        const s5 = stage.querySelector<HTMLElement>('.r2op-s5')
        if (s5) {
          plan.push([
            s5,
            [
              { offset: 0, clipPath: 'inset(0% 0% 100% 0%)' },
              { offset: 0.79, clipPath: 'inset(0% 0% 100% 0%)' },
              { offset: 0.8, clipPath: 'inset(0% 0% 0% 0%)' },
              { offset: 1, clipPath: 'inset(0% 0% 0% 0%)' },
            ],
            from,
            to,
          ])
        }

        const teamSection = revealSections.find((s) => s.dataset.reveal === 'team')
        if (teamSection) {
          const teamTop = teamSection.querySelector<HTMLElement>('.r2op-team__top')
          if (teamTop) {
            const topWins = [...teamTop.querySelectorAll<HTMLElement>('.r2op-line')]
            topWins.forEach((win, i) => {
              const inner = win.firstElementChild as HTMLElement
              const ratio = topWins.length > 1 ? i / (topWins.length - 1) : 0
              const t0 = 0.925 + ratio * 0.02
              plan.push([
                inner,
                seg(
                  t0,
                  t0 + 0.026,
                  { transform: 'translateY(105%)' },
                  { transform: 'translateY(0%)' }
                ),
                from,
                to,
              ])
            })
          }

          // Tear uncovers #team from bottom to top, so rows reveal calmly bottom-up
          const teamRows = [...teamSection.querySelectorAll<HTMLElement>('.r2op-years__row')]
          teamRows.forEach((row, i) => {
            const rev = teamRows.length - 1 - i
            const r0 = 0.89 + rev * 0.016
            const rule = row.querySelector<HTMLElement>('.r2op-years__rule')
            if (rule)
              plan.push([
                rule,
                seg(r0, r0 + 0.03, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }),
                from,
                to,
              ])
            row.querySelectorAll<HTMLElement>('.r2op-line').forEach((win, li) => {
              const inner = win.firstElementChild as HTMLElement
              const lt0 = r0 + li * 0.004
              plan.push([
                inner,
                seg(
                  lt0,
                  lt0 + 0.026,
                  { transform: 'translateY(105%)' },
                  { transform: 'translateY(0%)' }
                ),
                from,
                to,
              ])
            })
          })
        }
      } else {
        theaterRange = null
      }

      // Contact block driven strictly by scroll (normal flow below .r2op-theater)
      if (ct && ctMain && addr && ctParts.length === 3) {
        const ay = pageTop(addr)
        const from = ay - vh * 0.95
        const to = ay - vh * 0.4
        const at = (a: number, b: number) =>
          [from + (to - from) * a, from + (to - from) * b] as const

        ct.querySelectorAll<HTMLElement>('.ct-word > span').forEach((w, i) => {
          const [a, b] = at(0.02 + i * 0.04, 0.24 + i * 0.04)
          plan.push([
            w,
            [{ transform: 'translateY(110%)', easing: SETTLE }, { transform: 'translateY(0%)' }],
            a,
            b,
          ])
        })
        ;[
          [0.24, 0.46],
          [0.34, 0.54],
          [0.42, 0.64],
        ].forEach(([p0, p1], i) => {
          const [a, b] = at(p0, p1)
          plan.push([
            ctParts[i],
            [
              { transform: 'translateY(calc(105% + 0.5em))', easing: SETTLE },
              { transform: 'translateY(0em)' },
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
            const [a, b] = at(0.58 + i * 0.07, 0.78 + i * 0.07)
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

        const ways = ct.querySelector<HTMLElement>('.ct-ways')
        if (ways) {
          const wy = pageTop(ways)
          const wa = Math.max(wy - vh * 0.98, from + (to - from) * 0.45)
          const wb = Math.max(wy - vh * 0.58, wa + vh * 0.2)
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
                  {
                    transform: 'translateY(0.9em)',
                    clipPath: 'inset(-0.2em 100% -0.3em 0)',
                    easing: SETTLE,
                  },
                  { transform: 'translateY(0em)', clipPath: 'inset(-0.2em -0.4em -0.3em 0)' },
                ],
                t0 + len * 0.25,
                t0 + len * 0.95,
              ])
            if (v)
              plan.push([
                v,
                [
                  {
                    transform: 'translateY(0.9em)',
                    clipPath: 'inset(-0.2em 100% -0.3em 0)',
                    easing: SETTLE,
                  },
                  { transform: 'translateY(0em)', clipPath: 'inset(-0.2em -0.4em -0.3em 0)' },
                ],
                t0 + len * 0.45,
                t0 + len * 1.15,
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

      const key = coarse ? [vw] : [vh, vw, document.body.scrollHeight]
      if (key.length === built.length && key.every((v, i) => Math.abs(v - built[i]) <= 1.5)) {
        sync()
        return
      }
      built = key

      const old = anims
      anims = plan.map(([el, k, from, to]) => play(el, k, from, to))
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
      if (theaterRange && counterEl) {
        const [from, to] = theaterRange
        const p = Math.min(1, Math.max(0, (y - from) / (to - from)))
        let pct = 100
        if (p >= 0.48 && p < 0.54) {
          pct = Math.round(100 - ((p - 0.48) / 0.06) * 22)
        } else if (p >= 0.54 && p < 0.605) {
          pct = Math.round(78 - ((p - 0.54) / 0.065) * 16)
        } else if (p >= 0.605 && p < 0.66) {
          pct = Math.round(62 - ((p - 0.605) / 0.055) * 12)
        } else if (p >= 0.66) {
          pct = 50
        }
        const label = `${pct}%`
        if (counterEl.textContent !== label) counterEl.textContent = label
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
    // Touch Safari resizes the viewport height as its toolbar hides/shows; only rebuild on width/rotation
    const onCoarseResize = () => {
      if (Math.abs(document.documentElement.clientWidth - width) > 2) later()
    }
    const watch = coarse ? null : new ResizeObserver(later)
    watch?.observe(document.body)
    if (coarse) window.addEventListener('resize', onCoarseResize)
    later()
    void document.fonts?.ready.then(() => {
      width = 0
      built = []
      later()
    })
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      dead = true
      watch?.disconnect()
      window.removeEventListener('resize', onCoarseResize)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      anims.forEach((a) => a.cancel())
      retired.forEach((a) => a.cancel())
      if (counterEl) counterEl.textContent = '100%'
      for (const { el, hadDark, hadPaper } of layerMeta) {
        if (hadDark) el.setAttribute('data-dark', '')
        if (hadPaper) el.setAttribute('data-paper-plate', '')
      }
      for (const [el, kept] of nodes) el.replaceChildren(...kept)
    }
  }, [])

  return null
}
