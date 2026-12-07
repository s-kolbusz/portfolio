export type ResilientWorkerOptions<TIn, TOut> = {
  /** Factory invoking `new Worker(new URL('...worker.ts', import.meta.url), ...)` literally so bundlers detect it. */
  create: () => Worker
  initMessage: TIn
  onMessage: (data: TOut) => void
  isReady: (data: TOut) => boolean
  onFail: (error: Error) => void
  maxRetries?: number
  retryDelayMs?: number
}

export type ResilientWorker<TIn> = {
  post: (message: TIn, transfer?: Transferable[]) => void
  stop: () => void
}

const SCRIPT_LOAD_PATTERN = /importScripts|Failed to load script|Loading chunk/i
const BOOTSTRAP_FILE_PATTERN = /turbopack-worker/i
const NETWORK_ERROR_PATTERN = /NetworkError/i

/**
 * Classifies worker script/chunk loading failures (aborted subrequests, transient offline drops)
 * separately from runtime JS exceptions inside worker code.
 */
export function isWorkerLoadError(
  event: Pick<ErrorEvent, 'message' | 'filename' | 'error'>
): boolean {
  if (event.error instanceof Error && !SCRIPT_LOAD_PATTERN.test(event.error.message)) {
    return false
  }
  const message = event.message ?? ''
  if (!message && !event.filename && !event.error) return true
  if (SCRIPT_LOAD_PATTERN.test(message)) return true
  return (
    NETWORK_ERROR_PATTERN.test(message) &&
    (!event.filename || BOOTSTRAP_FILE_PATTERN.test(event.filename))
  )
}

/**
 * Spawns a Web Worker with a bounded retry for transient script/chunk fetch failures and
 * suppresses propagation of handled load errors onto `window.onerror`. Genuine runtime errors
 * still fall back UI cleanly while preserving error propagation for telemetry.
 */
export function createResilientWorker<TIn, TOut>({
  create,
  initMessage,
  onMessage,
  isReady,
  onFail,
  maxRetries = 1,
  retryDelayMs = 300,
}: ResilientWorkerOptions<TIn, TOut>): ResilientWorker<TIn> {
  let worker: Worker | null = null
  let stopped = false
  let ready = false
  let attempts = 0
  let retryTimer = 0

  const terminateCurrent = () => {
    if (!worker) return
    worker.onerror = null
    worker.onmessage = null
    worker.terminate()
    worker = null
  }

  const spawn = () => {
    if (stopped) return
    let next: Worker
    try {
      next = create()
    } catch (error) {
      stopped = true
      onFail(error instanceof Error ? error : new Error(String(error)))
      return
    }

    worker = next
    next.onmessage = ({ data }: MessageEvent<TOut>) => {
      if (stopped) return
      if (isReady(data)) ready = true
      onMessage(data)
    }
    next.onerror = (event: ErrorEvent) => {
      if (stopped) {
        event.preventDefault()
        return
      }
      const loadError = isWorkerLoadError(event)
      if (loadError) event.preventDefault()
      terminateCurrent()

      if (loadError && !ready && attempts < maxRetries) {
        attempts += 1
        retryTimer = window.setTimeout(spawn, retryDelayMs)
        return
      }

      stopped = true
      onFail(new Error(event.message || 'worker failed'))
    }

    next.postMessage(initMessage)
  }

  spawn()

  return {
    post: (message, transfer) => {
      if (stopped || !worker) return
      if (transfer) worker.postMessage(message, transfer)
      else worker.postMessage(message)
    },
    stop: () => {
      stopped = true
      if (retryTimer) {
        window.clearTimeout(retryTimer)
        retryTimer = 0
      }
      terminateCurrent()
    },
  }
}
