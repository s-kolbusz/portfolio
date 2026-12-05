/**
 * The photo of the aspect-preview page: its file, size in pixels and its subject (the fisherman), in
 * percent of the photo. Kept out of the client module so the server page can read it too.
 */
export const PHOTO = {
  src: '/images/aspect/fisherman.webp',
  name: 'fisherman.webp',
  w: 2000,
  h: 1125,
  subject: { x: 17, y: 38 },
  /**
   * The focal point that keeps him clear of a bottom headline in the 21:9 hero as well: he spans
   * 18% (cap) to 57% (feet) of the photo's height, and at 70% the hero shows 17%–93% with the
   * headline's worst case (HEADLINE.max of the frame) starting at 61%
   */
  clear: { x: 17, y: 70 },
}

/** the hero's headline band, as the README's overlays describe one: always 28%, at worst 42% */
export const HEADLINE = { label: 'Headline', min: 0.28, max: 0.42 }
