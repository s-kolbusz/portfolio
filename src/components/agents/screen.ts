let probe: HTMLElement | null = null

/**
 * The screen height this page's layout is built on: the small viewport (100svh), which the pinned
 * run, its track and the other parts are sized in. On the iPhone `innerHeight` grows and shrinks
 * with the browser's bar while scrolling, so any motion timed against it jumped and restarted
 * (owner, 2026-12-01); this one stays put. Where there is no bar it equals `innerHeight`.
 */
export function screenH() {
  if (!probe?.isConnected) {
    probe = document.createElement('i')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
  }
  return probe.offsetHeight || window.innerHeight
}
