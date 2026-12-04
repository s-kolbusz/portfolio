// Runs after `next build`: sends the browser source maps to Rustrak, then deletes them from the
// build, so errors in Rustrak show the real file and line while visitors never get the source.
//
// Portable: nothing here is specific to this site except the env below. To reuse it on another
// site, copy this file and release.mjs, set PACKAGE there, point MAPS_DIR at the bundler's output,
// and turn on debug IDs in the bundler (Next: turbopack.debugIds; Vite/Astro: the bundler plugin or
// a `sentry-cli sourcemaps inject` step before the upload). The whole recipe is in docs/error-reports.md.
//
// Env (Vercel → Settings → Environment Variables, Production only):
//   SENTRY_AUTH_TOKEN  a Rustrak API token (Rustrak → Settings → API Tokens). Secret.
//   SENTRY_URL         https://rustrak.limneidos.com   (default below)
//   SENTRY_PROJECT     the Rustrak project id or slug (default below: 2, this site)
//
// Without a token (a local build, a preview) the maps are only deleted, with a warning. With a token
// any failure stops the build: a deploy whose errors cannot be read is worth noticing.
import { execFileSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

import { COMMIT, RELEASE } from './release.mjs'

const MAPS_DIR = '.next/static'
const URL = process.env.SENTRY_URL ?? 'https://rustrak.limneidos.com'
const PROJECT = process.env.SENTRY_PROJECT ?? '2'
const TOKEN = process.env.SENTRY_AUTH_TOKEN
// Vercel previews build too; their maps would only fill Rustrak with releases nobody reports from.
const SKIP = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production'

const maps = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.map'))
    .map((e) => join(e.parentPath, e.name))

// Rustrak's release API: the organization part of the path is ignored, `_` is enough.
const api = async (method, path, body) => {
  const res = await fetch(`${URL}/api/0/projects/_/${PROJECT}/releases/${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    // A hung server must not hold the Vercel build until its own limit.
    signal: AbortSignal.timeout(30_000),
  })
  // 409 / 208: the release already exists (a rebuild of the same commit). Not an error.
  if (!res.ok && res.status !== 409 && res.status !== 208) {
    throw new Error(`${method} releases/${path} → ${res.status} ${await res.text()}`)
  }
}

const upload = async () => {
  // The release first, with its commit, so Rustrak can say which deploy brought an issue.
  await api('POST', '', { version: RELEASE, ref: COMMIT })
  execFileSync(
    'sentry-cli',
    // Turbopack already wrote the debug IDs into the bundles and the maps, so there is no `inject`
    // step: the files visitors get stay byte for byte what the build made. (sentry-cli's default
    // rewriting only touches the copies of the maps it uploads.)
    ['sourcemaps', 'upload', '--release', RELEASE, '--url-prefix', '~/_next/static', MAPS_DIR],
    {
      stdio: 'inherit',
      timeout: 300_000,
      env: { ...process.env, SENTRY_URL: URL, SENTRY_ORG: '_', SENTRY_PROJECT: PROJECT },
    }
  )
  await api('PUT', `${encodeURIComponent(RELEASE)}/`, { dateReleased: new Date().toISOString() })
}

const found = maps(MAPS_DIR)
if (found.length === 0) {
  throw new Error(`No source maps in ${MAPS_DIR}: is productionBrowserSourceMaps on?`)
}

if (TOKEN && !SKIP) {
  await upload()
  console.log(`Source maps: ${found.length} uploaded to Rustrak for ${RELEASE}`)
} else {
  console.warn(
    `Source maps: not uploaded (${SKIP ? `VERCEL_ENV=${process.env.VERCEL_ENV}` : 'no SENTRY_AUTH_TOKEN'}); deleting them only`
  )
}

for (const file of found) rmSync(file)
console.log(`Source maps: ${found.length} deleted from ${MAPS_DIR}, none will be served`)
