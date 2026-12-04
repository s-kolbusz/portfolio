# Error reports: Rustrak with release and source maps

How JavaScript errors from kolbusz.xyz reach Rustrak (https://rustrak.limneidos.com, project 2), and how
to set the same up on another site. Rustrak speaks the Sentry protocol, so the client is the Sentry
browser SDK and the upload tool is `sentry-cli`.

## What a report carries

- **The error**: message, stack trace as frames, the page URL.
- **The browser**: user agent and referrer (`dataCollection.httpHeaders: true`). Which browser and
  system an error happened in is half of the report.
- **The release**: `portfolio@<commit>`. Rustrak lists issues per release, shows which deploy brought
  each one, and finds the source maps uploaded for it.
- **Not** the visitor's IP address, cookies or user info. The Worker in front (`/api/e`) does not
  forward the IP.

## How it is wired

| Piece               | File                                         | Does                                                                                                                                          |
| ------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| First-error catcher | `src/components/analytics/error-reports.tsx` | Keeps errors from the first moment; imports the SDK only when one happens, so a visit without errors never downloads it                       |
| SDK setup           | `src/lib/rustrak.ts`                         | DSN, `release`, `tunnel: '/api/e'`, no tracing, replay or sessions                                                                            |
| Release name        | `scripts/release.mjs`                        | `PACKAGE@<commit>`, from `VERCEL_GIT_COMMIT_SHA` or `git rev-parse HEAD`. Read by the build and the upload, so they never disagree            |
| Source maps on      | `next.config.ts`                             | `productionBrowserSourceMaps: true`, `turbopack.debugIds: true`                                                                               |
| Upload and delete   | `scripts/upload-sourcemaps.mjs`              | Runs after `next build`: creates the release with its commit, uploads the maps, finalizes the release, deletes every `.map` so none is served |
| Tunnel              | `worker/analytics-proxy.ts`                  | `/api/e` on the site's own address, past ad blockers                                                                                          |

Matching is by **debug ID**, not by file name: Turbopack writes a `//# debugId=` into each bundle and
its map, and registers it in `globalThis._debugIds`; the SDK (11+) reads that and puts the ID on each
report; Rustrak finds the map with the same ID. So the URL prefix does not matter, and a map from one
build can never be applied to another.

## Environment (Vercel, Production only)

| Variable            | Value                                                        |
| ------------------- | ------------------------------------------------------------ |
| `SENTRY_AUTH_TOKEN` | A Rustrak API token: Rustrak → Settings → API Tokens. Secret |
| `SENTRY_URL`        | optional, default `https://rustrak.limneidos.com`            |
| `SENTRY_PROJECT`    | optional, default `2` (this site)                            |

Without the token the build still passes: the maps are deleted and a warning says they were not
uploaded. With the token, a failed upload stops the build, because a deploy whose errors cannot be
read is worth noticing. Preview builds (`VERCEL_ENV` other than `production`) never upload.

## Check it works

After a production deploy, `pnpm telemetry:check` checks the whole set on the live site in one
run: the Worker, a real visit to Rybbit, the opt-out, a test error, a page-speed report, debug IDs
in the bundles, and (with the read-only Rustrak token in the macOS keychain as `rustrak-check`, or
in `RUSTRAK_CHECK_TOKEN`) the release, the source maps, the error and the Web Vitals samples in
Rustrak itself. The test error lands in project 2 as one issue, "telemetry-check": resolve it after
reading. The steps below are the same checks by hand.

```bash
curl -H "Authorization: Bearer $SENTRY_AUTH_TOKEN" \
  "https://rustrak.limneidos.com/api/0/projects/_/2/files/source-maps/"
```

lists the uploaded maps. Then throw an error on the live site (devtools console:
`setTimeout(() => { throw new Error('source map check') })`) and open the issue in Rustrak: the frames
should name files under `src/` with real line numbers, not `chunks/0ngw….js`.

## Moving it to another site

1. Copy `scripts/release.mjs` and `scripts/upload-sourcemaps.mjs`. Set `PACKAGE` in the first, and
   `MAPS_DIR` and the default `SENTRY_PROJECT` in the second.
2. Turn on source maps with debug IDs in the bundler:
   - Next 16 (Turbopack): `productionBrowserSourceMaps: true` and `turbopack: { debugIds: true }`.
   - Astro / Vite: `build.sourcemap: 'hidden'`, and in the upload script run
     `sentry-cli sourcemaps inject <MAPS_DIR>` before `upload`, so the debug IDs go into the bundles
     (Vite writes none itself). `MAPS_DIR` is `dist`.
3. Pass `release` to the SDK's `init`, from the same `release.mjs` (Next: `env` in `next.config`;
   Vite: `define`).
4. Run the upload after the build: `"build": "<bundler build> && node scripts/upload-sourcemaps.mjs"`.
5. `pnpm add -D @sentry/cli@^2`. Version 4 is a different program (`sentry`, not `sentry-cli`) and is
   not what Rustrak documents.
6. Create a token in Rustrak and add it to the host's production env as `SENTRY_AUTH_TOKEN`.
7. Check with the `curl` and the thrown error above.
