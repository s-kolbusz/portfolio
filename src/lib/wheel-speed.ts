import type Lenis from 'lenis'

/**
 * How far one wheel or trackpad gesture moves the page. Lenis only smooths *when* the page arrives,
 * never *how far* it goes, and a trackpad already arrives smooth from the OS, so at 1 a natural
 * flick ran through two or three scroll-driven scenes at once (owner, 2026-11-30: "turbo fast").
 * Brakes multiply this base; they never reset to 1.
 */
export const WHEEL_BASE = 0.7

/**
 * Sets the wheel speed as a share of WHEEL_BASE. Lenis 1.3 reads the wheel multiplier from its
 * VirtualScroll's own options, copied at construction: lenis.options.wheelMultiplier changes nothing.
 */
export function setWheelFactor(lenis: Lenis, factor: number) {
  const wheel = (lenis as unknown as { virtualScroll?: { options: { wheelMultiplier: number } } })
    .virtualScroll?.options
  if (wheel) wheel.wheelMultiplier = WHEEL_BASE * factor
}
