// JavaScript errors to Rustrak, the Sentry-compatible server on the owner's VPS (2026-12-04, the
// same setup as stronypodhale.pl). Rustrak speaks the Sentry protocol, so the official SDK is the
// client: it parses stack traces into frames and groups repeats, which a hand-rolled sender would
// not.
//
// This module is not loaded on a normal visit. components/analytics/analytics.tsx keeps every
// error from the first moment and only then imports it, so a visit without errors never downloads
// the SDK. The SDK's own global handlers were not there when those first errors happened, so the
// caller hands them over to `start()`; later errors the SDK catches itself.
//
// The DSN is public by construction: every Sentry DSN ships to the browser. No tracing and no
// replay: those are the parts of the SDK that write to the visitor's storage, and neither is
// wanted. No sessions either: loaded only after an error, every session it saw would be a failed
// one, so its crash-free rate would read 0% and mean nothing.
import type { Breadcrumb } from '@sentry/browser'
import { addBreadcrumb, captureException, init } from '@sentry/browser'

export const RUSTRAK_DSN = 'https://3849f86fcbe54c73a0cd56ece6311e7b@rustrak.limneidos.com/2'

export const start = (missed: unknown[], crumbs: Breadcrumb[] = []) => {
  init({
    dsn: RUSTRAK_DSN,
    environment: 'production',
    // The commit this build came from (scripts/release.mjs). Rustrak groups issues by it, shows which
    // deploy brought each one, and finds the source maps uploaded for it.
    release: process.env.RELEASE,
    // Sentry 11 replaced sendDefaultPii with this, and collects user info, cookies and headers by
    // default. The browser's headers stay: in a browser they are only the user agent and the referrer,
    // and which browser and system an error happened in is half of the report (owner, 2026-12-04).
    // No user info (the address) and no cookies: those describe the visitor, not the error.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: true },
    // Through the site's own address, past ad blockers (worker/analytics-proxy.ts).
    tunnel: '/api/e',
    integrations: (defaults) => defaults.filter((i) => i.name !== 'BrowserSession'),
  })
  // What happened before the first error, kept by the inline script in analytics.tsx
  // with its own timestamps, so the report shows it in order.
  for (const crumb of crumbs) addBreadcrumb(crumb)
  for (const error of missed) captureException(error)
}
