/** The CV sheet's fitted size, shared by the zoom control (cv-sheet.tsx) and its first-paint script. */

/** an A4 sheet, 210 mm, in CSS pixels */
export const A4_WIDTH = (210 / 25.4) * 96
/** and its height, 297 mm: the stage keeps the fitted sheet's height at every zoom */
export const A4_HEIGHT = (297 / 25.4) * 96
/** the zoom steps above the fitted sheet: fit, then larger, up to four times */
export const STEPS = [1, 1.5, 2, 3, 4]

/**
 * The same fit as the component's, as a script that runs right after the sheet is parsed: the sheet shows
 * at its fitted size from the first paint, with no jump when the page hydrates. It carries fitCap
 * itself, so the two cannot drift.
 */
export const FIT_SCRIPT = `(function(){var s=document.querySelector('.cv-stage'),p=s&&s.querySelector('.cv-paper');if(!p)return;var cap=${fitCap.toString()},c=getComputedStyle(s),z=Math.min((s.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight))/${A4_WIDTH},cap(innerWidth));p.style.setProperty('--cv-s',String(z));s.style.setProperty('--cv-h',z*${A4_HEIGHT}+'px')})()`

/**
 * How large the fitted sheet may get on wide screens: the sizes the page had before (zoom 1.2 from 1280,
 * 1.4 from 1440, 1.6 from 1680), so the sheet does not grow past a readable page.
 */
/** the width the sheet has inside the stage: its padding is the room for the shadow */
export function sheetRoom(stage: HTMLElement) {
  const style = getComputedStyle(stage)
  return stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
}

export function fitCap(viewport: number) {
  if (viewport >= 1680) return 1.6
  if (viewport >= 1440) return 1.4
  if (viewport >= 1280) return 1.2
  return 1
}
