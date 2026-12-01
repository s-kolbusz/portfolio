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
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t))
const rgba = (c: number[]) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${c[3].toFixed(3)})`

// a computed colour as [r, g, b, a]
const parse = (css: string) => {
  const m = css.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
  return [m[0], m[1], m[2], m[3] ?? 1]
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
    }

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
      const on = y >= take && y < end
      band.toggleAttribute('data-handed', y >= take)
      cmd.style.visibility = y < end ? 'hidden' : ''
      line.toggleAttribute('hidden', !on)
      if (y < take) rows.style.setProperty('--printed', '0')
      if (y >= end) rows.style.removeProperty('--printed')
      // a little heavier while the line settles on the list
      const docking = on && y >= dock
      const d = span(y, dock, end)
      if (docking || braking) setWheel(docking ? 1 - 0.4 * Math.sin(Math.PI * d) : 1)
      braking = docking
      if (!on) return

      const e = glide(d)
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
      band.removeAttribute('data-handed')
      rows.removeAttribute('data-print')
      rows.style.removeProperty('--printed')
      cmd.style.visibility = ''
      line.setAttribute('hidden', '')
      if (braking) setWheel(1)
    }
  }, [lenis])

  return (
    <div ref={lineRef} className="ag-cmdline" aria-hidden="true" hidden>
      <em>{me}</em>
      {check}
      <i />
    </div>
  )
}
