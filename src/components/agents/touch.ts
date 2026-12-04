import { screenH } from './screen'

/**
 * Touch screens (phone and iPad, owner 2026-12-03): the agents page trembled and jumped on the
 * iPhone's Safari because copies fixed to the screen stood in for the real thing, moved by a script
 * a frame behind the scroll. The screens still hold on touch, the way the home page's pinned scenes
 * do (ready2order-scene): a plain CSS sticky stage in a tall track, and whatever moves is the real
 * element inside that stage. Things outside a held stage move on their own view of the scroll (their
 * way through the screen), which the browser keeps by itself in either direction. No fixed copies.
 * Computers (a fine pointer) keep the scripts as they are.
 */
export const touchScreen = () => matchMedia('(pointer: coarse)').matches

/** a touch screen that can play animations on the page's scroll (elsewhere on touch screens every
 * rule simply stands in its end state) */
export const touchMotion = () =>
  touchScreen() &&
  typeof ScrollTimeline !== 'undefined' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches

/*
 * Every motion on touch screens plays on the page's own scroll, at scroll positions in px measured
 * from the layout, never on a view of the scroll: a view timeline counts from the current screen
 * height, which on the iPhone grows and shrinks as Safari's bar hides and shows, so each move of the
 * bar moved every rule (rule 1's paper jumped 214 px at one scroll position, 2026-12-03). Positions
 * are measured again only when the width, the fonts or the page's content change.
 */
let root: ScrollTimeline | null = null
/** the page's scroll as one timeline, shared by everything that plays on it */
export const pageScroll = () =>
  (root ??= new ScrollTimeline({ source: document.documentElement, axis: 'block' }))

/** an element's top on the page as laid out (transforms and the scroll left out) */
export function pageTop(el: HTMLElement) {
  let y = 0
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop
  return y
}

/** the scroll position at which `subject`'s top stands at `f` of the small viewport's height (1 = the
 * screen's foot, 0 = its top, below 0 above the screen) */
export function scrollAt(subject: HTMLElement, f: number) {
  return pageTop(subject) - f * screenH()
}

/** Plays `keys` on `el` over the page's scroll from `from` to `to` (px). */
export function onScrollPx(
  el: Element,
  keys: Keyframe[],
  from: number,
  to: number,
  opts: { pseudoElement?: string; fill?: FillMode } = {}
) {
  return el.animate(keys, {
    fill: opts.fill ?? 'both',
    easing: 'linear',
    timeline: pageScroll(),
    rangeStart: `${from.toFixed(1)}px`,
    rangeEnd: `${Math.max(from + 0.1, to).toFixed(1)}px`,
    ...(opts.pseudoElement ? { pseudoElement: opts.pseudoElement } : {}),
  } as KeyframeAnimationOptions)
}

/** Plays `keys` on `el` while `subject`'s top goes from `from` to `to` (shares of the screen). */
export function onView(
  el: Element,
  keys: Keyframe[],
  subject: HTMLElement,
  from: number,
  to: number,
  pseudoElement?: string
) {
  return onScrollPx(el, keys, scrollAt(subject, from), scrollAt(subject, to), { pseudoElement })
}

/** Calls `cb` (a frame later) whenever the page's content changes its size; not for the screen's
 * height alone, which does not change the page's size */
export function onLayout(cb: () => void) {
  let seen = ''
  let raf = 0
  const watch = new ResizeObserver((entries) => {
    const r = entries[0]?.contentRect
    const now = r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ''
    if (now === seen) return
    const first = !seen
    seen = now
    if (first) return
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(cb)
  })
  watch.observe(document.body)
  return () => {
    watch.disconnect()
    cancelAnimationFrame(raf)
  }
}

/** keyframes that hold `a` up to `at` (0..1) and `b` after it: a step at one point of the range */
export function step(prop: string, a: string | number, b: string | number, at: number): Keyframe[] {
  const k = Math.min(Math.max(at, 0), 1)
  return [
    { offset: 0, [prop]: a },
    { offset: k, [prop]: a },
    { offset: Math.min(1, k + 1e-4), [prop]: b },
    { offset: 1, [prop]: b },
  ]
}

/** shown (opacity) only between `on` and `off` (0..1 of the range) */
export function shownBetween(on: number, off = 2): Keyframe[] {
  const a = Math.min(Math.max(on, 0), 1)
  const keys: Keyframe[] = [
    { offset: 0, opacity: 0 },
    { offset: a, opacity: 0 },
    { offset: Math.min(1, a + 1e-4), opacity: 1 },
  ]
  if (off <= 1) {
    const b = Math.max(off, a + 2e-4)
    keys.push({ offset: Math.min(1, b), opacity: 1 }, { offset: Math.min(1, b + 1e-4), opacity: 0 })
    keys.push({ offset: 1, opacity: 0 })
  } else keys.push({ offset: 1, opacity: 1 })
  return keys
}

/** A set of animations made for the current layout, dropped and made again when it changes. Once
 * ended (the component is gone) it takes no more: a late rebuild (fonts loading) cannot leave
 * animations behind. */
export function animSet() {
  let list: Animation[] = []
  let dead = false
  const clear = () => {
    list.forEach((a) => a.cancel())
    list = []
  }
  return {
    add: (a: Animation) => {
      if (dead) a.cancel()
      else list.push(a)
      return a
    },
    clear,
    end: () => {
      dead = true
      clear()
    },
    get dead() {
      return dead
    },
  }
}

/** keyframes of a caret that stands after the n-th letter at each step (x after 0..N letters) */
export function caretKeys(xs: number[], from: number, to: number): Keyframe[] {
  const keys: Keyframe[] = [{ offset: 0, transform: `translateX(${xs[0].toFixed(1)}px)` }]
  const n = xs.length - 1
  for (let i = 1; i <= n; i++) {
    const at = from + ((to - from) * i) / n
    keys.push({
      offset: Math.min(1, at - 1e-4),
      transform: `translateX(${xs[i - 1].toFixed(1)}px)`,
    })
    keys.push({ offset: Math.min(1, at), transform: `translateX(${xs[i].toFixed(1)}px)` })
  }
  keys.push({ offset: 1, transform: `translateX(${xs[n].toFixed(1)}px)` })
  // offsets must not go backwards
  let last = 0
  for (const k of keys) {
    k.offset = Math.max(last, k.offset as number)
    last = k.offset
  }
  return keys
}

/** how long the first screen's entry runs: the label and the title's words rise (subpage.css,
 * 0.15 s + 70 ms a word, 0.9 s each) */
const OPENING_MS = 1400

/**
 * Holds a rule's touch animations back until the first screen has come in. Made all at once (some
 * six hundred animations) they took the phone's main thread for a good part of a second right as the
 * page opened, and the title's words, which rise in the same frames, stood under their masks until it
 * was done: the title came in late, after the bands (owner's phone, 2026-12-03). The wait ends early
 * at the first scroll, or at once when the page does not stand at its top. Only animations wait:
 * whatever sets the layout (sticky, tops, heights) is done at once, or the page moves under the
 * reader when they come (a held rule 2 made late moved a reloaded page by 726 px). `build` stands in
 * for the rule's own until the wait is over; `cancel` goes in its cleanup.
 */
export function afterOpening(make: () => void) {
  let open = window.scrollY > 0
  let id = 0
  const go = () => {
    if (open) return
    open = true
    stop()
    make()
  }
  const stop = () => {
    window.clearTimeout(id)
    window.removeEventListener('scroll', go)
  }
  if (!open) {
    id = window.setTimeout(go, OPENING_MS)
    window.addEventListener('scroll', go, { passive: true })
  }
  return {
    build: () => {
      if (open) make()
    },
    cancel: stop,
  }
}
