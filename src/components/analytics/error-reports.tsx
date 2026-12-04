'use client'

import { useEffect } from 'react'

import type { Breadcrumb } from '@sentry/browser'

type Queue = {
  missed: unknown[]
  crumbs: Breadcrumb[]
  loaded?: boolean
  load: (() => void) | null
  onError: (e: ErrorEvent) => void
  onRejection: (e: PromiseRejectionEvent) => void
}

declare global {
  interface Window {
    __rustrak?: Queue
  }
}

// Hands the errors kept by the inline script (analytics.tsx) to the Sentry SDK, fetched on the first
// error only: a visit without errors downloads nothing. Errors arriving while it loads queue up;
// once the SDK runs it catches the rest itself, so the early listeners step aside. The queue exists
// only on the live host, outside automation, so everywhere else this does nothing.
export const ErrorReports = () => {
  useEffect(() => {
    const q = window.__rustrak
    if (!q || q.load) return
    let loading = false
    q.load = () => {
      if (loading) return
      loading = true
      const stop = () => {
        removeEventListener('error', q.onError)
        removeEventListener('unhandledrejection', q.onRejection)
      }
      import('@/lib/rustrak').then(
        (m) => {
          stop()
          // the SDK records its own from here on
          q.loaded = true
          m.start(q.missed.splice(0), q.crumbs.splice(0))
        },
        // A chunk that 404s (a page left open across a deploy): keep the queue and let the next
        // error try again, rather than dropping everything kept so far. A failure inside start()
        // is not retried: the queue has been handed over by then.
        () => {
          loading = false
        }
      )
    }
    if (q.missed.length) q.load()
  }, [])
  return null
}
