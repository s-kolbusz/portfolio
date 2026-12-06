'use client'

import { useEffect } from 'react'

/**
 * The site bar turns light over this page's ink parts (the run, the board), as it does over the hero's
 * dark sheet and the ready2order scene: every frame the page moves, each themed bar element checks
 * whether its own middle lies over a part marked `data-dark`.
 */
export function DarkBar() {
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      // A paper plate laid over a dark part covers it in paint order; evaluate the topmost layer at
      // each bar element's midpoint so sticky dark sections stacked underneath never win.
      const layers = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-dark], .ag-plate, [data-paper-plate], .r2op .sp-end'
        )
      ).map((el) => {
        const r = el.getBoundingClientRect()
        return { top: r.top, bottom: r.bottom, dark: el.hasAttribute('data-dark') }
      })
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-adapt-theme]'))) {
        if (el.dataset.adaptTheme === 'pointer') continue
        const r = el.getBoundingClientRect()
        const y = r.top + r.height / 2
        let on = false
        for (let i = layers.length - 1; i >= 0; i--) {
          if (y >= layers[i].top && y < layers[i].bottom) {
            on = layers[i].dark
            break
          }
        }
        if (el.classList.contains('dark') !== on) el.classList.toggle('dark', on)
      }
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    // from here on .dark is measured: the first paint's guess in site-nav.css steps aside
    document.documentElement.setAttribute('data-dark-bar', '')
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // the bar mounts after the loader and React may rewrite its class: check again whenever it changes
    const watch = new MutationObserver(schedule)
    watch.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => {
      watch.disconnect()
      cancelAnimationFrame(raf)
      document.documentElement.removeAttribute('data-dark-bar')
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-adapt-theme]'))) {
        if (el.dataset.adaptTheme !== 'pointer') el.classList.remove('dark')
      }
    }
  }, [])
  return null
}
