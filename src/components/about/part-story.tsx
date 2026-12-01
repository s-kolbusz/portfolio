'use client'

import { useEffect, useRef } from 'react'

import { onResize, pageTimeline, pageY, readStop, riseLines, viewAnim } from './stop'

/** the part above has been told; nothing here moves for this many screens of scrolling after it */
const CALM = 0.3
/** cars: the readout scrolls by over this share of the stop, after the story */
const READ = 0.4
/** ...after the window has grown out of the heading's capsule over this much */
const OPEN = 0.25
/** the rows start this far down (a share of their own height), so the first ones show in the window
 * and in the band that leaves the capsule */
const START_AT = 0.04
/** work: each project name comes in over this share of the stop */
const NAME = 0.08
/** ...after its capsule has come down from the heading over this much */
const FLY = 0.16
/** ...and the rules between them are drawn over this much */
const LINES = 0.14

/**
 * The two parts that tell themselves in text and one thing (owner, 2026-11-30; the plan in the
 * side-session notes, kim-ruch-os-czasu.md), one step at a time on the page's scroll:
 * - cars: the heading, the story, then the readout scrolls by as the cable reads it, its caption, and
 *   the decision;
 * - work: the heading, then project by project its name comes in like a door's title, its sentence and
 *   its note, and the decision.
 * The heading waits for the part above to be told and a calm stretch. On wider screens the part is held
 * still while its steps play (stop.tsx); on phones each thing moves on its own way through the
 * screen and the text rises in CSS (owner, 2026-12-01). Measured once and on every resize, then handed to the browser as
 * animations on the page's scroll timeline. With reduced motion, or with no scroll timeline, everything
 * stands in its final place.
 */
export function PartStory({ kind }: { kind: 'cars' | 'work' }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const path = ref.current?.closest<HTMLElement>('.ab-path')
    if (!path) return
    if (!('ScrollTimeline' in window)) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')

    let anims: Animation[] = []
    // the halves of the projects' capsules, made for each measurement
    let doors: HTMLElement[] = []
    let dead = false

    const measure = () => {
      if (dead) return
      anims.forEach((a) => a.cancel())
      anims = []
      doors.forEach((d) => d.remove())
      doors = []
      delete path.dataset.abStory
      delete path.dataset.abPhone
      delete path.dataset.abDone
      if (still.matches) return

      const root = document.documentElement
      const vh = window.innerHeight
      const max = root.scrollHeight - vh
      if (max <= 0) return
      const stop = readStop(path)
      // phones (no stop, owner 2026-12-01): each thing moves on its own way through the screen
      // (stop.tsx, viewAnim), so its steps are shares of that way, not page positions; the text
      // and the decision rise in CSS on their own views (about.css)
      const phone = !stop
      let o = phone
        ? (s: number) => Math.min(Math.max(s, 0), 1)
        : (s: number) => Math.min(Math.max(s / max, 0), 1)
      const ease = 'cubic-bezier(0.37, 0, 0.63, 1)'
      const inEase = getComputedStyle(root).getPropertyValue('--sp-in').trim() || ease
      const view = pageTimeline
      let run = (el: Element, keys: Keyframe[]) => {
        anims.push(el.animate(keys, { fill: 'both', timeline: view() }))
      }
      // on phones a run of steps on `subject`'s way through the screen, between two view ranges
      const along = (subject: Element, from: string, to: string) => {
        o = (s: number) => Math.min(Math.max(s, 0), 1)
        run = (el: Element, keys: Keyframe[]) => {
          anims.push(viewAnim(el, keys, subject, from, to))
        }
      }
      const held = Boolean(stop)
      // a step's length: a share of the stop when the part is held
      const span = (inStop: number) => (stop ? inStop * stop.len : 0)
      const text = (els: HTMLElement[], gate: number) =>
        els.length && !phone
          ? riseLines(els, run, o, { held, gate, step: 0.035 * vh, dur: 0.12 * vh, own: 0.32 * vh })
          : gate

      // 1. the heading, once the part above has been told and a calm stretch has passed
      const prev = path.previousElementSibling as HTMLElement | null
      const prevDone = Number(prev?.dataset.abDone)
      const calm = Number.isFinite(prevDone) ? prevDone + CALM * vh : 0
      const heading = path.querySelector<HTMLElement>('h2')
      const stands =
        heading && !phone
          ? riseLines(heading, run, o, {
              gate: calm,
              step: 0.04 * vh,
              dur: 0.14 * vh,
              own: 0.24 * vh,
            })
          : calm
      // in a held part the rest waits for the stop; it starts once the heading stands
      let at = stop ? Math.max(stands + 0.04 * vh, stop.start) : stands

      if (kind === 'cars') {
        // 2. the story
        at = text([...path.querySelectorAll<HTMLElement>('.ab-cars__body .ab-tx')], at)
        // 3. the readout window grows out of the heading's capsule (the readout in miniature) once
        // the story stands, on every width. Then the rows scroll by as the cable reads them
        const rows = path.querySelector('.ab-read__rows')
        const win = path.querySelector<HTMLElement>('.ab-read__win')
        const pill = path.querySelector<HTMLElement>('[data-ab-read]')
        if (rows && win) {
          const W = win.offsetWidth
          const H = win.offsetHeight
          const wr = win.getBoundingClientRect()
          const home = { x: wr.left + W / 2, y: pageY(win, wr) + H / 2 }
          // phones: out of the capsule and open, then the rows, on the window's way up the screen
          if (phone) along(win, 'cover 15%', 'cover 62%')
          const s0 = phone ? 0 : at
          const s1 = phone ? 0.45 : s0 + span(OPEN)
          if (pill?.offsetWidth && W && H) {
            const pw = pill.offsetWidth
            const ph = pill.offsetHeight
            const p = pill.getBoundingClientRect()
            const lifted = getComputedStyle(pill.parentElement ?? pill).transform
            const lift = lifted && lifted !== 'none' ? new DOMMatrix(lifted).m42 : 0
            // on phones too: a capsule standing in the window's place next to the heading's one read
            // as two pills (owner, 30.11, about the Home screen)
            const from = { x: p.left + pw / 2, y: pageY(pill, p) + ph / 2 - lift }
            const tilt = parseFloat(getComputedStyle(pill).rotate) || 0
            // the window at the capsule's width, shown only as a band of the capsule's height, over
            // its first rows (the same rows the capsule shows)
            const k = pw / W
            const band = Math.min(ph / k, H)
            const rowsEl = rows as HTMLElement
            const first =
              rowsEl.offsetTop +
              (parseFloat(getComputedStyle(rowsEl).paddingTop) || 0) +
              START_AT * rowsEl.offsetHeight
            const top = Math.min(Math.max(first - band * 0.12, 0), H - band)
            const r = band / 2
            // the band's centre, not the window's, sits on the capsule's centre
            const dy = (top + band / 2 - H / 2) * k
            const t = (tilt * Math.PI) / 180
            const onPill = `translate(${from.x - home.x + dy * Math.sin(t)}px, ${
              from.y - home.y - dy * Math.cos(t)
            }px) rotate(${tilt}deg) scale(${k})`
            const clipPill = `inset(${top}px 0px ${H - top - band}px 0px round ${r}px)`
            const radius = parseFloat(getComputedStyle(win).borderTopLeftRadius) || 0
            const clipAll = `inset(0px 0px 0px 0px round ${radius}px)`
            run(win, [
              { offset: 0, transform: onPill, clipPath: clipPill, opacity: 0 },
              {
                offset: o(s0 - 1),
                transform: onPill,
                clipPath: clipPill,
                opacity: 0,
                easing: 'steps(1, end)',
              },
              { offset: o(s0), transform: onPill, clipPath: clipPill, opacity: 1, easing: ease },
              {
                offset: o(s1),
                transform: 'translate(0px, 0px) rotate(0deg) scale(1)',
                clipPath: clipAll,
                opacity: 1,
              },
              {
                offset: 1,
                transform: 'translate(0px, 0px) rotate(0deg) scale(1)',
                clipPath: clipAll,
                opacity: 1,
              },
            ])
            // the capsule gives the readout up in the same frame and stays empty
            const inner = pill.firstElementChild
            run(pill, [
              {
                offset: 0,
                backgroundColor: '#1f1c18',
                boxShadow: 'inset 0 0 0 0px rgba(43, 38, 32, 0)',
              },
              {
                offset: o(s0 - 1),
                backgroundColor: '#1f1c18',
                boxShadow: 'inset 0 0 0 0px rgba(43, 38, 32, 0)',
                easing: 'steps(1, end)',
              },
              {
                offset: o(s0),
                backgroundColor: '#ece6da',
                boxShadow: 'inset 0 0 0 1.5px rgba(43, 38, 32, 0.12)',
              },
              {
                offset: 1,
                backgroundColor: '#ece6da',
                boxShadow: 'inset 0 0 0 1.5px rgba(43, 38, 32, 0.12)',
              },
            ])
            if (inner)
              run(inner, [
                { offset: 0, visibility: 'visible' },
                { offset: o(s0 - 1), visibility: 'visible', easing: 'steps(1, end)' },
                { offset: o(s0), visibility: 'hidden' },
                { offset: 1, visibility: 'hidden' },
              ])
          }
          const r1 = phone ? 1 : s1 + span(READ)
          run(rows, [
            { offset: 0, translate: `0 ${START_AT * 100}%` },
            { offset: o(s1), translate: `0 ${START_AT * 100}%`, easing: ease },
            { offset: o(r1), translate: '0 -55%' },
            { offset: 1, translate: '0 -55%' },
          ])
          at = r1
        }
        at = text([...path.querySelectorAll<HTMLElement>('.ab-read figcaption')], at)
      } else {
        // 2. project by project: its capsule comes down and opens over the name, then its sentence
        // and note
        const jobs = [...path.querySelectorAll<HTMLElement>('.ab-job')]
        // the heading's capsules, one per project, in the same order
        const pills = [...path.querySelectorAll<HTMLElement>('h2 .ab-pill')]
        jobs.forEach((job, i) => {
          const name = job.querySelector('.ab-job__n')
          if (name) {
            // phones: the doors come down and open on the name's way up the screen
            if (phone) along(name, 'cover 6%', 'cover 26%')
            const n0 = phone ? 0 : at
            // the rules between the projects are drawn as the first one comes in, from opposite
            // sides (owner, 30.11: they hung there empty before), over a little longer than the name
            if (i === 0) {
              const r1 = phone ? 1 : n0 + span(LINES)
              jobs.forEach((each) => {
                const rule = each.querySelector('.ab-job__rule')
                if (rule)
                  run(rule, [
                    { offset: 0, scale: '0 1' },
                    { offset: o(n0), scale: '0 1', easing: ease },
                    { offset: o(r1), scale: '1 1' },
                    { offset: 1, scale: '1 1' },
                  ])
              })
            }
            // the heading's capsule for this project comes down to its row and opens over the name
            // like a pair of doors: the two halves fold into the name's edges and the name is there
            // (owner, 30.11). Its picture leaves the heading in the same frame.
            const pill = pills[i]
            const f1 = phone ? 0.75 : n0 + span(FLY)
            const open = phone ? 1 : f1 + span(NAME)
            if (pill?.offsetWidth) {
              const lr = job.getBoundingClientRect()
              const ly = pageY(job, lr) + job.clientTop
              const p = pill.getBoundingClientRect()
              const lifted = getComputedStyle(pill.parentElement ?? pill).transform
              const lift = lifted && lifted !== 'none' ? new DOMMatrix(lifted).m42 : 0
              const nr = name.getBoundingClientRect()
              const pad = 0.12 * nr.height
              const tilt = parseFloat(getComputedStyle(pill).rotate) || 0
              const photo = getComputedStyle(pill).backgroundImage
              const box = (x: number, y: number, w: number, h: number) => ({
                left: `${x}px`,
                top: `${y}px`,
                width: `${w}px`,
                height: `${h}px`,
              })
              const from = {
                ...box(
                  p.left - lr.left - job.clientLeft,
                  pageY(pill, p) - lift - ly,
                  pill.offsetWidth,
                  pill.offsetHeight
                ),
                rotate: `${tilt}deg`,
                borderRadius: `${pill.offsetHeight / 2}px`,
              }
              const to = {
                ...box(
                  nr.left - lr.left - job.clientLeft - pad,
                  pageY(name, nr) - ly - pad,
                  nr.width + 2 * pad,
                  nr.height + 2 * pad
                ),
                rotate: '0deg',
                borderRadius: `${Math.round(pad)}px`,
              }
              ;(['inset(0% 50% 0% 0%)', 'inset(0% 0% 0% 50%)'] as const).forEach((half, side) => {
                const door = document.createElement('span')
                door.className = 'ab-door'
                door.setAttribute('aria-hidden', 'true')
                door.style.backgroundImage = photo
                job.appendChild(door)
                doors.push(door)
                const shut = side ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)'
                run(door, [
                  { offset: 0, ...from, clipPath: half, opacity: 0 },
                  {
                    offset: o(n0 - 1),
                    ...from,
                    clipPath: half,
                    opacity: 0,
                    easing: 'steps(1, end)',
                  },
                  { offset: o(n0), ...from, clipPath: half, opacity: 1, easing: ease },
                  { offset: o(f1), ...to, clipPath: half, opacity: 1, easing: ease },
                  { offset: o(open), ...to, clipPath: shut, opacity: 1 },
                  { offset: 1, ...to, clipPath: shut, opacity: 1 },
                ])
              })
              run(pill, [
                {
                  offset: 0,
                  backgroundImage: photo,
                  boxShadow: 'inset 0 0 0 0px rgba(43, 38, 32, 0)',
                },
                {
                  offset: o(n0 - 1),
                  backgroundImage: photo,
                  boxShadow: 'inset 0 0 0 0px rgba(43, 38, 32, 0)',
                  easing: 'steps(1, end)',
                },
                {
                  offset: o(n0),
                  backgroundImage: 'none',
                  boxShadow: 'inset 0 0 0 1.5px rgba(43, 38, 32, 0.12)',
                },
                {
                  offset: 1,
                  backgroundImage: 'none',
                  boxShadow: 'inset 0 0 0 1.5px rgba(43, 38, 32, 0.12)',
                },
              ])
            }
            // the name stands behind the doors from the moment they land
            run(name, [
              { offset: 0, visibility: 'hidden' },
              { offset: o(f1 - 1), visibility: 'hidden', easing: 'steps(1, end)' },
              { offset: o(f1), visibility: 'visible' },
              { offset: 1, visibility: 'visible' },
            ])
            const n1 = open
            at = n1
          }
          at = text([...job.querySelectorAll<HTMLElement>('.ab-tx, .ab-job__s')], at)
        })
      }

      // 4. the decision, as one piece, once the part has been told (and never before it is on the
      // screen: on wider screens it lies under the held stage and comes up after the stop)
      const dec = path.querySelector<HTMLElement>('.ab-dec')
      const decIn = dec?.querySelector<HTMLElement>('.ab-dec__in')
      let done = at
      if (dec && decIn && !phone) {
        const self = pageY(dec) - 0.88 * vh
        const d0 = Math.max(self, at + 0.03 * vh)
        const d1 = d0 + (self >= at ? 0.3 : 0.2) * vh
        run(decIn, [
          { offset: 0, transform: 'translateY(135%)' },
          { offset: o(d0), transform: 'translateY(135%)', easing: inEase },
          { offset: o(d1), transform: 'translateY(0%)' },
          { offset: 1, transform: 'translateY(0%)' },
        ])
        done = d1
      }
      path.dataset.abStory = ''
      if (phone) path.dataset.abPhone = ''
      // the next part waits for this one to be told
      path.dataset.abDone = String(Math.round(done))
      path.dispatchEvent(new Event('ab-done'))
    }

    measure()
    let raf = 0
    const again = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    // a held part is measured first (stop.tsx), and the part above says when it has been told
    path.addEventListener('ab-stop', again)
    const above = path.previousElementSibling
    above?.addEventListener('ab-done', again)
    const ro = new ResizeObserver(again)
    ro.observe(path)
    ro.observe(document.body)
    document.fonts?.ready.then(again)
    // the screen's height alone (a phone's toolbar) does not move anything
    const unResize = onResize(again)
    still.addEventListener('change', again)
    const late = window.setTimeout(again, 2600)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(late)
      unResize()
      still.removeEventListener('change', again)
      path.removeEventListener('ab-stop', again)
      above?.removeEventListener('ab-done', again)
      ro.disconnect()
      anims.forEach((a) => a.cancel())
      doors.forEach((d) => d.remove())
      delete path.dataset.abStory
      delete path.dataset.abPhone
      delete path.dataset.abDone
    }
  }, [kind])

  return <span ref={ref} hidden />
}
