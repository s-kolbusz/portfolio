import type { MetadataRoute } from 'next'

import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'

/** The home-screen icon is SK with the hero's drop; the icons come from scripts/icons/generate-icons.mjs. */
// eslint-disable-next-line no-restricted-syntax -- Next.js requires a default export for the manifest
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: 'Kolbusz',
    description: SITE_DESCRIPTION,
    start_url: '/',
    display: 'browser',
    background_color: '#fbf9f4',
    theme_color: '#2b2620',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
