'use client'

import { type CSSProperties, useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'
import { useScrollStore } from '@/lib/stores'

import { screenH } from './screen'
import { hiddenWithin, onScrollThread, shownWithin, swaps } from './scroll-swap'
import { animSet, onLayout, onScrollPx, onView, pageTop, touchMotion, touchScreen } from './touch'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t))
const rgba = (c: number[]) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${c[3].toFixed(3)})`

// a computed colour as [r, g, b, a]
const parse = (css: string) => {
  const m = css.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
  return [m[0], m[1], m[2], m[3] ?? 1]
}

/**
 * Touch screens (owner, 2026-12-03: the line sticks as on computers). The line is one element in a
 * rail: an absolutely placed box from my row on the first screen down to where rule 1's pinned screen
 * lets go. In it the line is sticky, so the browser holds it at the list's command line while the
 * first screen leaves and rule 1's text passes under it, keeps it there as the list's first line for
 * the whole run, and lets it go with the run. It starts where my row is, at its size, and takes the
 * list's size, colours and ground on the rail's own view of the scroll (animations the browser plays,
 * nothing written while scrolling). My row keeps only its paper; the list's own command line stays
 * hidden. The rail's place and length are set when measured, never while scrolling.
 */
function lineOnTouch(els: {
  line: HTMLElement
  rail: HTMLElement
  band: HTMLElement
  cmd: HTMLElement
  pin: HTMLElement
  track: HTMLElement
  em: HTMLElement
  cur: HTMLElement
}) {
  const { line, rail, band, cmd, pin, track, em, cur } = els
  const set = animSet()
  const px = (el: Element, prop: string) =>
    parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0
  const look = (row: HTMLElement) => {
    const e = row.querySelector('em')!
    const c = row.querySelector<HTMLElement>('.ag-cursor, .ag-rows__cmd-cur')!
    return {
      fs: px(row, 'font-size'),
      lh: px(row, 'line-height') || px(row, 'font-size'),
      pad: px(row, 'padding-top'),
      em: e.getBoundingClientRect().width + px(e, 'margin-right'),
      cw: c.offsetWidth,
      ch: c.offsetHeight,
      cm: px(c, 'margin-left'),
      cv: getComputedStyle(c).verticalAlign,
    }
  }
  const colour = (css: string) => {
    const probe = document.createElement('i')
    probe.style.cssText = `position:absolute;visibility:hidden;color:${css}`
    rail.appendChild(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }
  const rgba = (css: string, a: number) => {
    const m = css.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
    return `rgba(${m[0]}, ${m[1]}, ${m[2]}, ${a})`
  }

  const build = () => {
    if (set.dead) return
    set.clear()
    rail.style.top = ''
    rail.style.height = ''
    // pinned only (agents.css, min-height 620px): elsewhere the list keeps its own line
    // my row's ink and paper (agents.css): cover 48%..74% of its way through the small viewport, as
    // page scroll positions (a view of the scroll moved with Safari's bar)
    const sh = screenH()
    const bandTop = pageTop(band)
    const coverAt = (k: number) => bandTop - sh + k * (sh + band.offsetHeight)
    band.style.setProperty('--band-a', `${coverAt(0.48).toFixed(1)}px`)
    band.style.setProperty('--band-b', `${coverAt(0.74).toFixed(1)}px`)
    band.setAttribute('data-page', '')
    const on = getComputedStyle(pin).position === 'sticky'
    rail.toggleAttribute('data-on', on)
    line.hidden = !on
    band.toggleAttribute('data-handed', on)
    pin.toggleAttribute('data-line', on)
    if (!on) return
    const vh = screenH()
    const A = look(band)
    const B = look(cmd)
    // the line holds where the list's command line stands in the pinned screen
    const T = cmd.offsetTop
    rail.style.setProperty('--hold', `${T}px`)
    const base = rail.offsetParent instanceof HTMLElement ? pageTop(rail.offsetParent) : 0
    const bandY = bandTop
    const trackY = pageTop(track)
    const trackH = track.offsetHeight
    const lineB = 2 * B.pad + B.lh
    // the rail ends where the line, at the list's size, stands when the pinned screen lets go
    const railEnd = trackY + trackH - vh + T + lineB
    rail.style.top = `${(bandY - base).toFixed(1)}px`
    rail.style.height = `${Math.max(0, railEnd - bandY).toFixed(1)}px`

    // shares of the screen where the rail's top (= my row's top) stands at each moment
    const D = (trackY - bandY) / vh
    const atTrack = (f: number) => f - D
    const held = T / vh
    const shrink0 = atTrack(0.55)
    const shrink1 = atTrack(0)
    const run = (el: Element, keys: Keyframe[], from: number, to: number, pseudo?: string) =>
      set.add(onView(el, keys, rail, from, to, pseudo))
    const ease = 'cubic-bezier(0.65, 0, 0.35, 1)'

    // its size: my row's, then the list's as the list comes up under it
    run(
      line,
      [
        {
          fontSize: `${A.fs}px`,
          lineHeight: `${A.lh}px`,
          paddingTop: `${A.pad}px`,
          paddingBottom: `${A.pad}px`,
          easing: ease,
        },
        {
          fontSize: `${B.fs}px`,
          lineHeight: `${B.lh}px`,
          paddingTop: `${B.pad}px`,
          paddingBottom: `${B.pad}px`,
        },
      ],
      shrink0,
      shrink1
    )
    run(em, [{ width: `${A.em}px`, easing: ease }, { width: `${B.em}px` }], shrink0, shrink1)
    run(
      cur,
      [
        {
          width: `${A.cw}px`,
          height: `${A.ch}px`,
          marginLeft: `${A.cm}px`,
          verticalAlign: A.cv,
          backgroundColor: colour('var(--sys-liquid)'),
          easing: ease,
        },
        {
          width: `${B.cw}px`,
          height: `${B.ch}px`,
          marginLeft: `${B.cm}px`,
          verticalAlign: B.cv,
          backgroundColor: colour('var(--ag-green)'),
        },
      ],
      shrink0,
      shrink1
    )
    // its ink: as my row's while the paper slides off it (agents.css: cover 48%..74% of its view)
    const ink = colour('var(--sys-ink)')
    const paper = colour('var(--sys-paper)')
    const cover = (k: number) => 1 - k * (1 + band.offsetHeight / vh)
    run(line, [{ color: ink }, { color: paper }], cover(0.48), cover(0.74))
    run(em, [{ color: rgba(ink, 0.45) }, { color: rgba(paper, 0.4) }], cover(0.48), cover(0.74))
    // its ground once it holds: a strip a shade lighter than the ink with ink above it to the
    // screen's top (what scrolls up passes under it, with a hard edge), the strip darkening to the
    // ink as the list settles under it, and gone once it has (on or off, never half)
    const g0 = held - 0.02
    const g1 = shrink1
    const len = Math.max(1e-3, g0 - g1)
    const k = (f: number) => Math.min(1, Math.max(2e-4, (g0 - f) / len))
    const strip = `color-mix(in srgb, ${paper} 7%, ${ink})`
    const off = 'rgba(0, 0, 0, 0)'
    const kS = k(shrink0)
    const kE = k(shrink1 + 0.05 * (shrink0 - shrink1))
    run(
      line,
      [
        { offset: 0, backgroundColor: off },
        { offset: 1e-4, backgroundColor: strip },
        { offset: kS, backgroundColor: strip },
        { offset: Math.max(kS, kE - 1e-4), backgroundColor: ink },
        { offset: Math.max(kS, kE), backgroundColor: off },
        { offset: 1, backgroundColor: off },
      ],
      g0,
      g1
    )
    run(
      line,
      [
        { offset: 0, backgroundColor: off },
        { offset: 1e-4, backgroundColor: ink },
        { offset: Math.max(1e-4, kE - 1e-4), backgroundColor: ink },
        { offset: Math.max(1e-4, kE), backgroundColor: off },
        { offset: 1, backgroundColor: off },
      ],
      g0,
      g1,
      '::before'
    )
    // its cursor jumps into the first check as the run starts (agents.css: --p 0.015..0.025)
    const atP = (p: number) => trackY + p * (trackH - vh)
    set.add(
      // forwards only: before it the cursor blinks (agents.css)
      onScrollPx(cur, [{ opacity: 1 }, { opacity: 0 }], atP(0.015), atP(0.025), {
        fill: 'forwards',
      })
    )
  }
  // my row's typing and cursor play on the page's clock from its first paint: the line, shown
  // later, takes the same start, so it is my row, typed where it was
  const sync = () => {
    const mine = band.querySelector('.ag-cursor')?.getAnimations() ?? []
    const start = mine[0]?.startTime
    if (start == null) return
    line.getAnimations({ subtree: true }).forEach((a) => {
      if (a instanceof CSSAnimation) a.startTime = start
    })
  }
  build()
  sync()
  void document.fonts.ready.then(build)
  const unResize = onResize(build)
  const unLayout = onLayout(build)
  return () => {
    unResize()
    unLayout()
    set.end()
    band.removeAttribute('data-page')
    rail.removeAttribute('data-on')
    rail.style.top = ''
    rail.style.height = ''
    line.hidden = true
    band.removeAttribute('data-handed')
    pin.removeAttribute('data-line')
  }
}

/**
 * Handoff first screen -> 1 (scenario 2026-11-30, mechanism approved the same day): my line
 * "ja › sprawdzam" is the command, rule 1's list of checks is its run. As the first screen leaves,
 * the line does not go with it: it stays at the top of the screen as a command line (on an ink strip,
 * so rule 1's text passes under it), and when the list arrives it settles on it as the list's first
 * line, at the list's size. From there its cursor jumps into the first check as the run starts
 * (agents.css, .ag-rows__cmd). All of it follows the scroll both ways. Without scripts or with
 * reduced motion the first screen keeps its line and the list shows its own command line.
 */
export function OpenToRun({ me, check }: { me: string; check: string }) {
  const lenis = useScrollStore((state) => state.lenis)
  const lineRef = useRef<HTMLDivElement>(null)

  // the typed words end at their real width: `--n * 1ch` is the width of n zeros, and in Safari the
  // band's font set that narrower than the word, so "done" was typed as "don" (2026-12-03)
  useEffect(() => {
    const fit = () =>
      document.querySelectorAll<HTMLElement>('.ag-band .ag-type').forEach((el) => {
        // the text's own width (the box is clipped while it types, so it can't tell)
        const r = document.createRange()
        r.selectNodeContents(el)
        const w = `${r.getBoundingClientRect().width.toFixed(2)}px`
        el.style.setProperty('--w', w)
        // Safari keeps the keyframes it resolved when the animation started
        el.getAnimations().forEach((a) => {
          if (a.effect instanceof KeyframeEffect)
            a.effect.setKeyframes([{ width: '0' }, { width: w }])
        })
      })
    fit()
    void document.fonts.ready.then(fit)
  }, [])

  useEffect(() => {
    const line = lineRef.current
    const band = document.querySelector<HTMLElement>('.ag-band--me')
    const cmd = document.querySelector<HTMLElement>('.ag-rows__cmd')
    const pin = document.querySelector<HTMLElement>('.ag-r1__pin')
    const em = line?.querySelector<HTMLElement>('em')
    const cur = line?.querySelector<HTMLElement>('i')
    const rows = pin?.querySelector<HTMLElement>('.ag-rows')
    if (!line || !band || !cmd || !pin || !em || !cur || !rows) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // touch screens: the same line, held by the browser (sticky in its rail), its look on the scroll
    if (touchScreen()) {
      const rail = line.parentElement
      const track = pin.parentElement
      if (!touchMotion() || !rail || !track) return
      return lineOnTouch({ line, rail, band, cmd, pin, track, em, cur })
    }

    const wheel = (lenis as unknown as { virtualScroll?: { options: { wheelMultiplier: number } } })
      ?.virtualScroll?.options
    const setWheel = (v: number) => {
      if (wheel) wheel.wheelMultiplier = v
    }

    type Look = {
      fs: number
      lh: number
      pad: number
      em: number
      cw: number
      ch: number
      cm: number
      cv: number
    }
    let A: Look = { fs: 1, lh: 1, pad: 0, em: 0, cw: 0, ch: 0, cm: 0, cv: 0 }
    let B: Look = { ...A }
    let bandY = 0
    let bandH = 0
    let cmdY = 0
    let S = 0
    let take = 0
    let dock = 0
    let end = 1
    let sticky = false
    let barSeen = false
    let colors = {
      ink: [0, 0, 0, 1],
      paper: [0, 0, 0, 1],
      liquid: [0, 0, 0, 1],
      green: [0, 0, 0, 1],
    }

    const px = (el: Element, prop: string) =>
      parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0
    const look = (row: HTMLElement): Look => {
      const e = row.querySelector('em')!
      const c = row.querySelector<HTMLElement>('.ag-cursor, .ag-rows__cmd-cur')!
      const fs = px(row, 'font-size')
      return {
        fs,
        lh: (px(row, 'line-height') || fs) / fs,
        pad: px(row, 'padding-top'),
        em: e.getBoundingClientRect().width + px(e, 'margin-right'),
        cw: c.offsetWidth,
        ch: c.offsetHeight,
        cm: px(c, 'margin-left'),
        cv: (parseFloat(getComputedStyle(c).verticalAlign) || 0) / fs,
      }
    }
    const measure = () => {
      const vh = screenH()
      A = look(band)
      B = look(cmd)
      const br = band.getBoundingClientRect()
      bandY = br.top + window.scrollY
      bandH = br.height
      cmdY = cmd.getBoundingClientRect().top + window.scrollY
      // the command line holds where the list's own command line will be, under the site bar; the
      // paper has slid off my row by then (agents.css: it leaves over cover 48%..74% of the band's
      // view, which ends lower on the screen than the line holds)
      // (the site bar may mount after this page and slide in, so it is looked up each time, by layout)
      const bar = document.querySelector<HTMLElement>('.site-bar')
      barSeen = !!bar
      sticky = getComputedStyle(pin).position === 'sticky'
      if (sticky) {
        // pinned: the list's command line sits at a fixed height in the pinned screen (agents.css),
        // and the run sticks when its track's top reaches the screen's top
        const pinY = pin.getBoundingClientRect().top + window.scrollY
        S = cmdY - pinY
        end = pinY
      } else {
        // not pinned (phones, short screens): the list rises to the command line under the bar
        S = (bar ? bar.offsetTop + bar.offsetHeight : 0) + 6
        end = cmdY - S
      }
      take = bandY - S
      end = Math.max(end, take + 1)
      dock = Math.max(take, end - vh * 0.55)
      // the page's own ink and paper, resolved by the browser (they may be written in any notation)
      const probe = document.createElement('i')
      probe.style.cssText =
        'position:absolute;visibility:hidden;color:var(--sys-ink);background:var(--sys-paper)'
      line.parentElement?.appendChild(probe)
      const ps = getComputedStyle(probe)
      colors = {
        ink: parse(ps.color),
        paper: parse(ps.backgroundColor),
        liquid: parse(getComputedStyle(band.querySelector('.ag-cursor')!).backgroundColor),
        green: parse(getComputedStyle(cmd.querySelector('.ag-rows__cmd-cur')!).backgroundColor),
      }
      probe.remove()
      // touch screens: the swaps between my row (scrolling), the command line (standing) and the
      // list's command line are made by the browser on its scroll (scroll-swap.ts)
      swapped.clear(line, cmd, ...kids)
      thread = onScrollThread()
      if (thread) {
        kids.forEach((k) => swapped.add(hiddenWithin(k, take, 1e7)))
        swapped.add(shownWithin(line, take, end))
        swapped.add(hiddenWithin(cmd, 0, end))
      }
    }

    const swapped = swaps()
    const kids = Array.from(band.children) as HTMLElement[]
    let thread = false
    let raf = 0
    let last = -1
    let braking = false
    const write = () => {
      raf = 0
      if (!barSeen && document.querySelector('.site-bar')) remeasure()
      const y = window.scrollY
      if (Math.abs(y - last) < 0.5) return
      last = y
      const vh = screenH()
      // (on touch screens the browser shows and hides them, so the line is drawn a little before and
      // after its stretch, ready for the frame the scroll reaches it)
      const lead = thread ? vh * 0.5 : 0
      const on = y >= take - lead && y < end + lead
      if (!thread) {
        band.toggleAttribute('data-handed', y >= take)
        cmd.style.visibility = y < end ? 'hidden' : ''
      }
      line.toggleAttribute('hidden', !on)
      if (y < take) rows.style.setProperty('--printed', '0')
      if (y >= end) rows.style.removeProperty('--printed')
      // a little heavier while the line settles on the list
      const docking = on && y >= dock
      const d = span(y, dock, end)
      if (docking || braking) setWheel(docking ? 1 - 0.4 * Math.sin(Math.PI * d) : 1)
      braking = docking
      if (!on) return

      const e = glide(clamp01(d))
      // the line never moves: it only takes the list's size as the list comes up under it
      const top = S
      // my row's ink: the same as the band's while the paper is still sliding off it
      const cover = (vh - (bandY - y)) / (vh + bandH)
      const m = span(cover, 0.48, 0.74)
      const text = mix(colors.ink, colors.paper, m)
      const label = mix([...colors.ink.slice(0, 3), 0.45], [...colors.paper.slice(0, 3), 0.4], m)
      const s = line.style
      s.transform = `translateY(${top.toFixed(1)}px)`
      s.fontSize = `${lerp(A.fs, B.fs, e).toFixed(2)}px`
      s.lineHeight = lerp(A.lh, B.lh, e).toFixed(3)
      s.paddingBlock = `${lerp(A.pad, B.pad, e).toFixed(1)}px`
      s.color = rgba(text)
      // the ground under the line: in at once (the paper has nearly left), with a hard lower edge, so
      // what scrolls up passes under the prompt; gone as the list settles under it
      // on or off, never half: a see-through ink would grey whatever passes under it
      s.setProperty('--ground', y >= take + vh * 0.02 && d < 0.95 ? '1' : '0')
      // the line is a visible terminal row (a shade lighter than the ink), so what scrolls up slides
      // under a real strip instead of vanishing at an edge no one can see (owner, 2026-12-01); it
      // darkens to the ink as the list settles, where it becomes the list's own command row
      s.setProperty('--strip', (1 - e).toFixed(3))
      em.style.width = `${lerp(A.em, B.em, e).toFixed(1)}px`
      em.style.color = rgba(label)
      cur.style.width = `${lerp(A.cw, B.cw, e).toFixed(1)}px`
      cur.style.height = `${lerp(A.ch, B.ch, e).toFixed(1)}px`
      cur.style.backgroundColor = rgba(mix(colors.liquid, colors.green, e))
      // an idle terminal cursor blinks; it stops once the list arrives and the run is about to start
      line.toggleAttribute('data-idle', e === 0)
      // the run's output is printed under the command, line by line, as the list comes up to it
      rows.style.setProperty('--printed', String(Math.floor(span(d, 0.3, 0.92) * (count + 0.999))))
      cur.style.marginLeft = `${lerp(A.cm, B.cm, e).toFixed(1)}px`
      cur.style.verticalAlign = `${lerp(A.cv, B.cv, e).toFixed(3)}em`
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(write)
    }
    const remeasure = () => {
      const was = cmd.style.visibility
      cmd.style.visibility = ''
      measure()
      cmd.style.visibility = was
      last = -1
      write()
    }
    const resized = new ResizeObserver(remeasure)

    const count = rows.children.length
    rows.setAttribute('data-print', '')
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
      swapped.clear(line, cmd, ...kids)
      band.removeAttribute('data-handed')
      rows.removeAttribute('data-print')
      rows.style.removeProperty('--printed')
      cmd.style.visibility = ''
      line.setAttribute('hidden', '')
      if (braking) setWheel(1)
    }
  }, [lenis])

  return (
    <div className="ag-cmdrail">
      <div ref={lineRef} className="ag-cmdline" aria-hidden="true" hidden>
        <em>{me}</em>
        <span className="ag-cmdline__type" style={{ '--n': check.length } as CSSProperties}>
          {check}
        </span>
        <i />
      </div>
    </div>
  )
}
