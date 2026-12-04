/**
 * Swaps played on the page's own scroll. Where a part of the page hands over from something that
 * scrolls to something that stands (a fixed copy taking over from a word as it reaches its place),
 * the moment of the swap must be exactly the scroll position where the two coincide. On the iPhone
 * the page scrolls on its own thread and a script hears of it late, so a swap made by a script shows
 * the scrolling one a few pixels past its place and the page jumps (owner, 2026-12-03). Here the swap
 * is a scroll-driven animation on the page's scroll, at absolute scroll positions, so the browser
 * makes it on the frame the scroll gets there, in either direction.
 */

/** Touch screens that can play animations on the scroll (elsewhere the scripts swap, as before). */
export const onScrollThread = () =>
  typeof ScrollTimeline !== 'undefined' &&
  matchMedia('(pointer: coarse)').matches &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches

let root: ScrollTimeline | null = null
const page = () => (root ??= new ScrollTimeline({ source: document.documentElement }))

/**
 * Plays `keyframes` on `el` while the page's scroll is within [from, to] (px from the top). With
 * fill 'none' they hold only inside that stretch, so the element's own style rules outside it.
 */
export function onScroll(
  el: HTMLElement,
  keyframes: Keyframe[],
  from: number,
  to: number,
  fill: FillMode = 'none'
) {
  return el.animate(keyframes, {
    fill,
    easing: 'linear',
    timeline: page(),
    rangeStart: `${Math.max(0, from).toFixed(1)}px`,
    rangeEnd: `${Math.max(from + 0.1, to).toFixed(1)}px`,
  } as KeyframeAnimationOptions)
}

/** Shown only while the scroll is within [from, to); hidden elsewhere. */
export function shownWithin(el: HTMLElement, from: number, to: number) {
  el.style.opacity = '0'
  return onScroll(el, [{ opacity: 1 }, { opacity: 1 }], from, to - 0.1)
}

/** Hidden while the scroll is within [from, to); shown elsewhere. */
export function hiddenWithin(el: HTMLElement, from: number, to: number) {
  return onScroll(el, [{ opacity: 0 }, { opacity: 0 }], from, to - 0.1)
}

/** A set of swaps, all dropped and remade on each measure. */
export function swaps() {
  let list: Animation[] = []
  return {
    add: (a: Animation) => void list.push(a),
    clear: (...els: HTMLElement[]) => {
      list.forEach((a) => a.cancel())
      list = []
      els.forEach((el) => el.style.removeProperty('opacity'))
    },
  }
}
