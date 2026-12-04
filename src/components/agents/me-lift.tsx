'use client'

import { useEffect } from 'react'

/**
 * Rule 1's "I judge look and motion myself" paper is lifted to the eye and the sentence is drawn past
 * it (agents.css, .ag-me). The CSS needs two lengths it cannot know: the sentence's width (--tw, how
 * far the enlarged sentence has to travel to show its last word) and the distance from the band to
 * the middle of the pinned screen (--dy, where the lifted paper is held). Both are measured on layout
 * (transforms do not change them) and again whenever the page's size changes.
 */
export function MeLift() {
  useEffect(() => {
    const me = document.querySelector<HTMLElement>('.ag-me')
    const text = me?.querySelector<HTMLElement>('p')
    const pin = document.querySelector<HTMLElement>('.ag-r1__pin')
    if (!me || !text || !pin) return
    const measure = () => {
      // the widest line of the sentence, not the paragraph's box
      const range = document.createRange()
      range.selectNodeContents(text)
      const rects = Array.from(range.getClientRects())
      const s = new DOMMatrixReadOnly(getComputedStyle(me).transform).a || 1
      const tw = rects.reduce((w, r) => Math.max(w, r.width), 0) / s
      me.style.setProperty('--tw', `${tw.toFixed(1)}px`)
      // layout offsets (relative to the pinned screen), so the paper's own motion does not enter
      // the measure. The lifted paper is held between the command line and "done": as large as fits
      // there (up to the CSS --S), centred in that space, so it never cuts "done" half way
      const done = pin.querySelector<HTMLElement>('.ag-ok p')
      const cmd = pin.querySelector<HTMLElement>('.ag-rows__cmd')
      const top = cmd ? cmd.offsetTop : 76
      const bottom = done ? done.offsetTop : pin.clientHeight
      const room = Math.max(0, bottom - top - 16)
      me.style.removeProperty('--S')
      const cssS = parseFloat(getComputedStyle(me).getPropertyValue('--S')) || 4.5
      const fit = Math.min(cssS, room / me.offsetHeight)
      me.style.setProperty('--S', fit.toFixed(3))
      const centre = me.offsetTop + me.offsetHeight / 2
      me.style.setProperty('--dy', `${(top + 8 + room / 2 - centre).toFixed(1)}px`)
    }
    const resized = new ResizeObserver(measure)
    resized.observe(pin)
    void document.fonts.ready.then(measure)
    measure()
    return () => resized.disconnect()
  }, [])
  return null
}
