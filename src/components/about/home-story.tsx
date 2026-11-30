'use client'

import { useEffect, useRef } from 'react'

import { pageY, readStop, riseLines } from './stop'

/** where the energy pill's picture lies in the dashboard screenshot (1600 x 1200): the grid-to-house
 * flow, x, y, w, h in its pixels (energy-pill.webp was cut from here) */
const SHOT = { w: 1600, h: 1200 }
const CROP = { x: 120, y: 584, w: 368, h: 104 }
/** the steps of a held Home part (stop.tsx), as shares of the stop: the fence is home by 0.28
 * (pill-opens.tsx), then the story, the screen, the apps */
const TEXT_AT = 0.22
const SCREEN_AT = 0.5
const SCREEN = 0.16
const APPS = 0.24
/** phones: the capsule opens when the screen's centre is this far down the screen, over this many
 * screens of scrolling, and the apps gather over this many more */
const PHONE_AT = 0.7
const PHONE_OPEN = 0.18
const PHONE_APPS = 0.22
/** the apps grow at their places over this share of their stretch, then run into the screen */
const GROW = 0.18

/**
 * The Home part told one thing at a time (owner, 2026-11-30; the plan in the side-session notes,
 * kim-ruch-os-czasu.md): the heading, the fence out of its pill and home again (pill-opens.tsx), then
 * the story rises in the room the fence leaves, then the second capsule opens into the Home Assistant
 * screen in its own place, then the vendors' apps gather into it while their names in the story get
 * wired up, then the decision. On wider screens the part is held still while this plays (stop.tsx);
 * on phones the steps follow the column down the screen, each waiting for the one before.
 *
 * The screen leaves its capsule only after the fence is home, so two flights never run at once. On
 * wider screens it flies out of the heading's capsule, which stays on the screen all through the
 * stop; a second capsule standing in the screen's place read as a duplicate (owner, 30.11). On phones
 * the heading is far above by then, so the capsule stands where the screen will be.
 *
 * Measured once and on every resize (after the stop and the fence, which announce their own
 * measurements), then handed to the browser as animations on the page's scroll timeline. With
 * reduced motion, or with no scroll timeline, everything stands in its final place.
 */
export function HomeStory() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const merge = ref.current?.parentElement
    const path = merge?.closest<HTMLElement>('.ab-path')
    const screen = merge?.querySelector<HTMLElement>('.ab-screen')
    const shot = screen?.querySelector<HTMLElement>('.ab-screen__shot')
    const pill = path?.querySelector<HTMLElement>('[data-ab-to-screen]')
    const text = path?.querySelector<HTMLElement>('.ab-home__text')
    const dec = path?.querySelector<HTMLElement>('.ab-dec')
    if (!merge || !path || !screen || !shot || !pill || !text || !dec) return
    if (!('ScrollTimeline' in window)) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')

    let anims: Animation[] = []
    let dead = false

    const measure = () => {
      if (dead) return
      anims.forEach((a) => a.cancel())
      anims = []
      delete path.dataset.abStory
      delete path.dataset.abDone
      if (still.matches) return
      // the fence's way home, as it measured it; without its flight the part tells itself on its own
      const [across, landed] = (path.dataset.abFence ?? '').split(',').map(Number)
      if (!Number.isFinite(landed)) {
        // the next part waits on this one: tell it there is nothing to wait for
        path.dispatchEvent(new Event('ab-done'))
        return
      }
      const stop = readStop(path)

      const root = document.documentElement
      const vh = window.innerHeight
      const max = root.scrollHeight - vh
      const W = screen.offsetWidth
      const H = screen.offsetHeight
      const pw = pill.offsetWidth
      const ph = pill.offsetHeight
      if (!W || !H || !pw || !ph || max <= 0) return

      const o = (s: number) => Math.min(Math.max(s / max, 0), 1)
      const ease = 'cubic-bezier(0.37, 0, 0.63, 1)'
      const view = () => new ScrollTimeline({ source: root, axis: 'block' })
      const run = (el: Element, keys: Keyframe[]) =>
        anims.push(el.animate(keys, { fill: 'both', timeline: view() }))

      // 0. the heading: its own rise, as about.css has it (cover 8% to 32%), but on the page's scroll:
      // inside a held stage a word's own view would stretch over the whole stop
      const heading = path.querySelector<HTMLElement>('h2')
      if (heading) riseLines(heading, run, o, { gate: 0, step: 0, dur: 0, own: 0.24 * vh })

      // 1. the story, once the fence is (nearly) home: in the room it leaves on wider screens
      const textAt = stop ? stop.start + TEXT_AT * stop.len : landed
      const told = riseLines(text, run, o, {
        held: Boolean(stop),
        gate: textAt,
        step: 0.035 * vh,
        dur: 0.12 * vh,
        own: 0.32 * vh,
      })

      // 2. the screen stands in its place from the start, switched off: the hardware. The software,
      // the dashboard, comes out of the "programowo" capsule and lights it up (owner, 30.11: the
      // empty place under the story looked like a hole; the fence covers it while it lies across)
      const r = screen.getBoundingClientRect()
      const centre = { x: r.left + W / 2, y: pageY(screen, r) + H / 2 }
      const s0 = stop
        ? Math.max(told, stop.start + SCREEN_AT * stop.len)
        : Math.max(told, centre.y - PHONE_AT * vh)
      const s2 = s0 + (stop ? SCREEN * stop.len : PHONE_OPEN * vh)
      const s3 = s2 + (stop ? APPS * stop.len : PHONE_APPS * vh)

      // the picture at home in the glass, and the crop in its own box: it covers the box from the
      // top, centred across
      const SW = shot.offsetWidth
      const SH = shot.offsetHeight
      const sr = shot.getBoundingClientRect()
      const home = { x: sr.left + SW / 2, y: pageY(shot, sr) + SH / 2 }
      const k0 = Math.max(SW / SHOT.w, SH / SHOT.h)
      const cx = ((SW - SHOT.w * k0) / 2 + CROP.x * k0) / SW
      const cy = (CROP.y * k0) / SH
      const cw = (CROP.w * k0) / SW
      const ch = (CROP.h * k0) / SH
      const tilt = parseFloat(getComputedStyle(pill).rotate) || 0
      const round = Math.min(parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0, ph / 2)
      // the capsule: the crop at the pill's size, turned like it
      const kx = pw / (cw * SW)
      const ky = ph / (ch * SH)
      const ox = (cx + cw / 2 - 0.5) * SW * kx
      const oy = (cy + ch / 2 - 0.5) * SH * ky
      const t = (tilt * Math.PI) / 180
      const rx = ox * Math.cos(t) - oy * Math.sin(t)
      const ry = ox * Math.sin(t) + oy * Math.cos(t)
      // wider screens: the heading stands on the screen all through the stop, so the picture leaves
      // the heading's own capsule (board A frame 4). Phones: the heading is far above by then, so the
      // capsule stands in the middle of the switched-off glass.
      const p = pill.getBoundingClientRect()
      const lifted = getComputedStyle(pill.parentElement ?? pill).transform
      const lift = lifted && lifted !== 'none' ? new DOMMatrix(lifted).m42 : 0
      const at = stop ? { x: p.left + pw / 2, y: pageY(pill, p) + ph / 2 - lift } : centre
      const onPill = `translate(${at.x - home.x - rx}px, ${at.y - home.y - ry}px) rotate(${tilt}deg) scale(${kx}, ${ky})`
      const clipPill = `inset(${cy * 100}% ${(1 - cx - cw) * 100}% ${(1 - cy - ch) * 100}% ${
        cx * 100
      }% round ${round / kx}px / ${round / ky}px)`
      const clipAll = 'inset(0% 0% 0% 0% round 0px / 0px)'
      const atHome = 'translate(0px, 0px) rotate(0deg) scale(1, 1)'

      // the heading's capsule gives its picture up as it leaves
      const photo = getComputedStyle(pill).backgroundImage
      run(pill, [
        { offset: 0, backgroundImage: photo },
        { offset: o(s0 - 1), backgroundImage: photo, easing: 'steps(1, end)' },
        { offset: o(s0), backgroundImage: 'none' },
        { offset: 1, backgroundImage: 'none' },
      ])
      // on wider screens the switched-off screen is not there before the fence lies across over its
      // place: the fence uncovers it on its way home (owner, 30.11)
      if (stop && Number.isFinite(across)) {
        run(screen, [
          { offset: 0, visibility: 'hidden' },
          { offset: o(across - 1), visibility: 'hidden', easing: 'steps(1, end)' },
          { offset: o(across), visibility: 'visible' },
          { offset: 1, visibility: 'visible' },
        ])
      }
      run(shot, [
        // on wider screens it is in the heading's capsule till then, so it is not in the glass yet;
        // the capsule's picture and the flying one swap in one frame
        { offset: 0, transform: onPill, clipPath: clipPill, opacity: stop ? 0 : 1 },
        {
          offset: o(s0 - 1),
          transform: onPill,
          clipPath: clipPill,
          opacity: stop ? 0 : 1,
          easing: 'steps(1, end)',
        },
        { offset: o(s0), transform: onPill, clipPath: clipPill, opacity: 1, easing: ease },
        { offset: o(s2), transform: atHome, clipPath: clipAll, opacity: 1 },
        { offset: 1, transform: atHome, clipPath: clipAll, opacity: 1 },
      ])

      // 3. the apps grow at their places around the open screen, then run into it; the names in the
      // story are wired up as they go (Home Assistant with the screen itself)
      const grown = s2 + (s3 - s2) * GROW
      const inside = s2 + (s3 - s2) * 0.75
      const wire = (el: Element, a: number, b: number) =>
        run(el, [
          { offset: 0, backgroundSize: '0% 2px' },
          { offset: o(a), backgroundSize: '0% 2px', easing: ease },
          { offset: o(b), backgroundSize: '100% 2px' },
          { offset: 1, backgroundSize: '100% 2px' },
        ])
      const names = [...text.querySelectorAll('b')]
      const apps = [...screen.querySelectorAll<HTMLElement>('.ab-apps li')]
      apps.forEach((li) => {
        const cs = getComputedStyle(li)
        const out = `translate(${cs.getPropertyValue('--tx').trim() || '0'}, ${
          cs.getPropertyValue('--ty').trim() || '0'
        }) rotate(${cs.getPropertyValue('--r').trim() || '0deg'})`
        run(li, [
          { offset: 0, transform: `${out} scale(0)`, opacity: 1 },
          { offset: o(s2), transform: `${out} scale(0)`, opacity: 1, easing: 'ease-out' },
          { offset: o(grown), transform: `${out} scale(1)`, opacity: 1, easing: ease },
          { offset: o(inside), transform: 'translate(0, 0) rotate(0deg) scale(0.6)', opacity: 1 },
          { offset: o(s3), transform: 'translate(0, 0) rotate(0deg) scale(0.2)', opacity: 0 },
          { offset: 1, transform: 'translate(0, 0) rotate(0deg) scale(0.2)', opacity: 0 },
        ])
      })
      const appNames = apps.map((li) => li.textContent?.trim().toLowerCase() ?? '')
      for (const b of names) {
        const word = b.textContent?.trim().toLowerCase() ?? ''
        if (appNames.some((a) => a && word.startsWith(a))) wire(b, grown, inside)
        else wire(b, s0, s2)
      }

      // 4. the decision, as one piece, once the apps are in (and never before it is on the screen)
      const decIn = dec.querySelector<HTMLElement>('.ab-dec__in')
      let allTold = s3
      if (decIn) {
        const self = pageY(dec) - 0.88 * vh
        const d0 = Math.max(self, s3 + 0.03 * vh)
        const d1 = d0 + (self >= s3 ? 0.3 : 0.2) * vh
        allTold = d1
        const inEase =
          getComputedStyle(document.documentElement).getPropertyValue('--sp-in').trim() || ease
        run(decIn, [
          { offset: 0, transform: 'translateY(135%)' },
          { offset: o(d0), transform: 'translateY(135%)', easing: inEase },
          { offset: o(d1), transform: 'translateY(0%)' },
          { offset: 1, transform: 'translateY(0%)' },
        ])
      }
      path.dataset.abStory = ''
      // the next part waits for this one to be told (print-opens.tsx)
      path.dataset.abDone = String(Math.round(allTold))
      path.dispatchEvent(new Event('ab-done'))
    }

    // the stop and the fence measure first and say so; the story follows each of their measurements
    path.addEventListener('ab-fence', measure)
    still.addEventListener('change', measure)
    measure()
    return () => {
      dead = true
      path.removeEventListener('ab-fence', measure)
      still.removeEventListener('change', measure)
      anims.forEach((a) => a.cancel())
      delete path.dataset.abStory
      delete path.dataset.abDone
    }
  }, [])

  return <span ref={ref} hidden />
}
