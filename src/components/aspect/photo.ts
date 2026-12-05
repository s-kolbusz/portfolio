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
}
