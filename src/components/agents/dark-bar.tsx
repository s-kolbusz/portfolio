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
      // a paper plate laid over the end of an ink part (rule 2's paper rises over the run) covers it:
      // the ink part ends where the plate begins
      const plates = Array.from(document.querySelectorAll<HTMLElement>('.ag-plate')).map(
        (el) => el.getBoundingClientRect().top
      )
      const dark = Array.from(document.querySelectorAll<HTMLElement>('[data-dark]')).map((el) => {
        const r = el.getBoundingClientRect()
        const over = plates.filter((top) => top > r.top && top < r.bottom)
        return { top: r.top, bottom: Math.min(r.bottom, ...over) }
      })
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-adapt-theme]'))) {
        if (el.dataset.adaptTheme === 'pointer') continue
        const r = el.getBoundingClientRect()
        const y = r.top + r.height / 2
        const on = dark.some((d) => y >= d.top && y < d.bottom)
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
