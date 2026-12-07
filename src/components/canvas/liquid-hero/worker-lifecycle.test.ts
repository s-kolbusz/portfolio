import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createResilientWorker, isWorkerLoadError } from './worker-lifecycle'

type FakeWorker = {
  onmessage: ((event: MessageEvent<unknown>) => void) | null
  onerror: ((event: ErrorEvent) => void) | null
  postMessage: ReturnType<typeof vi.fn>
  terminate: ReturnType<typeof vi.fn>
  emitMessage: (data: unknown) => void
  emitError: (init: Partial<ErrorEvent> & { preventDefault?: () => void }) => {
    defaultPrevented: boolean
  }
}

function makeFakeWorker(): FakeWorker {
  const worker: FakeWorker = {
    onmessage: null,
    onerror: null,
    postMessage: vi.fn(),
    terminate: vi.fn(),
    emitMessage: (data) => {
      worker.onmessage?.({ data } as MessageEvent<unknown>)
    },
    emitError: (init) => {
      let defaultPrevented = false
      const event = {
        message: init.message ?? '',
        filename: init.filename ?? '',
        error: init.error ?? null,
        preventDefault: () => {
          defaultPrevented = true
          init.preventDefault?.()
        },
      } as unknown as ErrorEvent
      worker.onerror?.(event)
      return { defaultPrevented }
    },
  }
  return worker
}

function setupWorker(overrides: { maxRetries?: number; create?: () => Worker } = {}) {
  const workers: FakeWorker[] = []
  const onMessage = vi.fn()
  const onFail = vi.fn()

  const handle = createResilientWorker<{ type: string }, { ready?: boolean }>({
    create:
      overrides.create ??
      (() => {
        const w = makeFakeWorker()
        workers.push(w)
        return w as unknown as Worker
      }),
    initMessage: { type: 'init' },
    onMessage,
    isReady: (d) => Boolean(d.ready),
    onFail,
    retryDelayMs: 300,
    ...(overrides.maxRetries === undefined ? {} : { maxRetries: overrides.maxRetries }),
  })

  return { workers, onMessage, onFail, handle }
}

describe('isWorkerLoadError', () => {
  it('detects importScripts, bootstrap NetworkError, and empty fetch ErrorEvents', () => {
    expect(
      isWorkerLoadError({
        message:
          "Uncaught NetworkError: Failed to execute 'importScripts' on 'WorkerGlobalScope': The script at 'https://kolbusz.xyz/_next/static/immutable/chunks/a.js' failed to load.",
        filename: '',
        error: null,
      })
    ).toBe(true)
    expect(isWorkerLoadError({ message: '', filename: '', error: null })).toBe(true)
    expect(
      isWorkerLoadError({
        message: 'NetworkError: worker bootstrap failed',
        filename: 'https://kolbusz.xyz/_next/static/immutable/chunks/turbopack-worker-123.js',
        error: null,
      })
    ).toBe(true)
    expect(
      isWorkerLoadError({ message: 'Loading chunk 42 failed', filename: 'x.js', error: null })
    ).toBe(true)
  })

  it('returns false for runtime exceptions inside worker code', () => {
    expect(
      isWorkerLoadError({
        message: "Uncaught TypeError: Cannot read properties of undefined (reading 'x')",
        filename: 'physics.worker.ts',
        error: new TypeError('boom'),
      })
    ).toBe(false)
    expect(
      isWorkerLoadError({
        message: 'Uncaught NetworkError: simulated error',
        filename: 'https://kolbusz.xyz/_next/static/chunks/physics.worker.ts',
        error: null,
      })
    ).toBe(false)
    expect(
      isWorkerLoadError({
        message: 'NetworkError inside step',
        filename: '',
        error: new Error('NetworkError inside step'),
      })
    ).toBe(false)
  })
})

describe('createResilientWorker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('retries once on initial load error, calls preventDefault, and recovers without onFail', () => {
    const { workers, onMessage, onFail, handle } = setupWorker()

    expect(workers).toHaveLength(1)
    expect(workers[0].postMessage).toHaveBeenCalledWith({ type: 'init' })

    const err1 = workers[0].emitError({
      message: "Uncaught NetworkError: Failed to execute 'importScripts' on 'WorkerGlobalScope'",
    })
    expect(err1.defaultPrevented).toBe(true)
    expect(workers[0].terminate).toHaveBeenCalledTimes(1)
    expect(onFail).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    expect(workers).toHaveLength(2)
    expect(workers[1].postMessage).toHaveBeenCalledWith({ type: 'init' })

    workers[1].emitMessage({ ready: true })
    expect(onMessage).toHaveBeenCalledWith({ ready: true })
    expect(onFail).not.toHaveBeenCalled()

    handle.stop()
    expect(workers[1].terminate).toHaveBeenCalledTimes(1)
  })

  it('suppresses window propagation and calls onFail when retry also fails to load', () => {
    const { workers, onFail } = setupWorker({ maxRetries: 1 })

    const err1 = workers[0].emitError({
      message: 'NetworkError: Failed to load script',
    })
    expect(err1.defaultPrevented).toBe(true)
    vi.advanceTimersByTime(300)

    const err2 = workers[1].emitError({
      message: "Failed to execute 'importScripts' on 'WorkerGlobalScope'",
    })
    expect(err2.defaultPrevented).toBe(true)
    expect(workers[1].terminate).toHaveBeenCalledTimes(1)
    expect(onFail).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Failed to execute 'importScripts' on 'WorkerGlobalScope'",
      })
    )
  })

  it('suppresses post-init load errors without retrying and falls back via onFail', () => {
    const { workers, onFail } = setupWorker({ maxRetries: 1 })
    workers[0].emitMessage({ ready: true })

    const err = workers[0].emitError({
      message: 'Loading chunk 99 failed',
    })
    expect(err.defaultPrevented).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(workers).toHaveLength(1)
    expect(onFail).toHaveBeenCalledTimes(1)
  })

  it('does not suppress propagation or retry on real runtime errors inside the worker', () => {
    const { workers, onFail } = setupWorker()

    const err = workers[0].emitError({
      message: 'Uncaught TypeError: division by zero in step()',
      filename: 'physics.worker.ts',
      error: new TypeError('bad step'),
    })
    expect(err.defaultPrevented).toBe(false)
    vi.advanceTimersByTime(1000)
    expect(workers).toHaveLength(1)
    expect(onFail).toHaveBeenCalledTimes(1)
  })

  it('cancels a scheduled retry cleanly when stop() is called before retry fires', () => {
    const { workers, onFail, handle } = setupWorker()

    workers[0].emitError({ message: '' })
    handle.stop()
    vi.advanceTimersByTime(1000)
    expect(workers).toHaveLength(1)
    expect(onFail).not.toHaveBeenCalled()
  })

  it('handles synchronous errors thrown by create() without leaking', () => {
    const { onFail } = setupWorker({
      create: () => {
        throw new Error('CSP blocked Worker')
      },
    })
    expect(onFail).toHaveBeenCalledWith(expect.objectContaining({ message: 'CSP blocked Worker' }))
  })
})
