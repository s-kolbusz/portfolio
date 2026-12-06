---
title: Prevent Web Worker importScripts NetworkError from bubbling to window.onerror
author: Sebastian
date: 2026-12-06
branch: fix/worker-load-fallback
id: l-f9a8d76d
scope: repo
status: active
src: agent
touches:
  - src/components/canvas/liquid-hero/liquid-stage.ts
  - src/components/canvas/liquid-hero/drops-stage.ts
  - src/components/analytics/analytics.tsx
---

In Web Workers, an error handler on worker.onerror must call event.preventDefault() for expected network/importScripts load failures (KOLBUSZ-XYZ-1); otherwise the error also dispatches onto window.onerror even after the stage catches it and falls back cleanly. createResilientWorker retries transient load errors once (300ms), calls preventDefault() for load errors, leaves real worker JS runtime exceptions unprevented so telemetry still captures them, and records e.filename/lineno/colno in analytics.tsx error.source breadcrumbs when e.error is null.
