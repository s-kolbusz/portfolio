import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

import { RELEASE } from './scripts/release.mjs'
import { externalProjectRedirects, legacyRedirects } from './src/data/project-redirects'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const nextConfig: NextConfig = {
  reactCompiler: true,
  // the day of the build, shown in act 4 as the site's last change (how-i-work.tsx)
  // RELEASE: the commit, on every error report (src/lib/rustrak.ts, scripts/release.mjs)
  env: { BUILD_DATE: new Date().toISOString().slice(0, 10), RELEASE },
  // Source maps for Rustrak, so an error shows the real file and line, not minified code. Debug IDs
  // tie each bundle to its map; the SDK reads them from globalThis._debugIds. The maps are uploaded
  // and then deleted by scripts/upload-sourcemaps.mjs, so they are never served to visitors.
  productionBrowserSourceMaps: true,
  turbopack: { debugIds: true },
  experimental: {
    optimizePackageImports: ['@phosphor-icons/react', 'gsap', 'lenis'],
  },
  allowedDevOrigins: ['192.168.1.35'],
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [75, 90],
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/en',
        permanent: true,
      },
      // client work first: its old case-study addresses go straight to stronypodhale.pl in one hop
      ...externalProjectRedirects(),
      ...legacyRedirects(),
    ]
  },
  async rewrites() {
    return [
      {
        source: '/:locale/sitemap.xml',
        destination: '/:locale/sitemap',
      },
    ]
  },
}

export default withNextIntl(nextConfig)
