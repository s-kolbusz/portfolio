'use client'

import { useEffect, useRef } from 'react'

import { onResize } from '@/components/about/stop'

import { screenH } from './screen'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
const glide = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export type SessionTask = {
  /** the task's name, as the main session sends it out */
  name: string
  /** the file it returns */
  file: string
  /** what came back besides the file: one finding, or nothing */
  found?: string
  /** its session's log, one tool call a line */
  log: string[]
  /** how many thousand tokens its session used in the end */
  k: number
}

/**
 * Each task's stretch of the pinned scroll (0..1): [open, work ends, card lands]. The first two are
 * told in full; the last three go by fast, the rule is clear by then. The main session's summary
 * (the file that goes over to rule 5) is written last.
 */
const SPANS: [number, number, number][] = [
  [0.02, 0.33, 0.42],
  [0.44, 0.62, 0.7],
  [0.71, 0.76, 0.785],
  [0.79, 0.84, 0.865],
  [0.87, 0.92, 0.945],
]
const SUMMARY: [number, number] = [0.95, 0.99]
/** the notes under the title, one at a time: where each takes over from the one before */
const NOTES_AT = [0, 0.42, 0.8]
/** the main session's own tokens (thousands) before the first task, and what each card adds */
const MAIN_K = 148
const CARD_K = 4

/**
 * Rule 4, "one session, one topic, one agent", told with what it is made of: two conversations with
 * an agent. The main session keeps the direction; each task goes to a session of its own whose log
 * (and token count) grows with the scroll, and comes back as one card: a file, a few sentences, maybe
 * a finding. The main session grows by a few thousand tokens a task; the bar below adds up what the
 * five task sessions used, what one session doing all five would have had to hold (owner, 2026-12-02:
 * main ~150k, a task session 200-300k, five tasks in one session ~1M). The scroll is the clock: every
 * value is a function of where the pinned scroll is, so it plays as fast as it is scrolled, and back.
 * Without the pin (short screens, reduced motion) the plate stands in its end state.
 */
export function SessionsLog({
  say,
  notes,
  brief,
  briefLines,
  tasks,
  file,
  t,
}: {
  say: string[]
  notes: string[]
  brief: string
  briefLines: string[]
  tasks: SessionTask[]
  file: string
  t: {
    main: string
    side: string
    you: string
    agent: string
    stage: string
    out: string
    back: string
    found: string
    closed: string
    working: string
    summary: string
    bar: string
    barTotal: string
    /** thousands of tokens, e.g. "{n} tys." / "{n}k" */
    k: string
  }
}) {
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const track = stage?.parentElement
    const plate = stage?.closest<HTMLElement>('.ag-r4')
    if (!stage || !track || !plate) return
    const reducedQ = matchMedia('(prefers-reduced-motion: reduce)')
    const q = <T extends HTMLElement>(sel: string, root: ParentNode = stage) =>
      root.querySelector<T>(sel)
    const qa = (sel: string, root: ParentNode = stage) =>
      Array.from(root.querySelectorAll<HTMLElement>(sel))

    const briefEl = q('.ag-r4__brief')
    const reel = q('.ag-r4__reel')
    const noteEls = qa('.ag-r4__tx')
    const mainK = q('[data-main-k]')
    const sideName = q('[data-side-name]')
    const sideState = q('[data-side-state]')
    const sideK = q('[data-side-k]')
    const side = q('.ag-r4__side')
    const summaryLine = q('[data-summary-line]')
    const thread = q('.ag-r4__thread')
    const room = q('[data-summary-room]')
    const threadRows = thread
      ? qa(':scope > p, :scope > .ag-r4__turn > *, :scope > [data-summary-room]', thread)
      : []
    const stackEl = q('.ag-r4__stack')
    const stackText = stackEl && q('[data-text]', stackEl)
    if (!briefEl || !reel || !mainK || !side || !stackEl || !stackText || !sideName) return

    const groups = tasks.map((_, i) => ({
      out: q(`[data-out="${i}"]`),
      slot: q(`[data-slot="${i}"]`),
      fly: q(`[data-fly="${i}"]`),
      ask: q(`[data-ask="${i}"]`),
      log: q(`[data-log="${i}"]`),
      lines: qa(`[data-log="${i}"] > *`),
      seg: q(`[data-seg="${i}"]`),
      segNum: q(`[data-seg="${i}"] b`),
    }))
    const fmt = (n: number) => t.k.replace('{n}', String(Math.round(n)))
    const setText = (el: HTMLElement | null, s: string) => {
      if (el && el.textContent !== s) el.textContent = s
    }
    /** each log line's share of its session's tokens: tool calls are not all the same size */
    const weights = tasks.map((task) => {
      const w = task.log.map((line, j) => 0.6 + ((line.length * 7 + j * 13) % 10) / 10)
      const sum = w.reduce((a, b) => a + b, 0)
      return w.map((v) => v / sum)
    })

    // ---------- geometry ----------
    let phone = false
    let reelSteps: number[] = []
    const px = (el: Element | null, prop: string) =>
      el ? parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0 : 0
    const measure = () => {
      phone = stage.clientWidth <= 700
      // the notes come one at a time: each pushes the one before up and out of the slot
      const slot = reel.parentElement
      if (slot && playing) {
        const hs = noteEls.map((el) => el.offsetHeight)
        const gap = px(noteEls[1] ?? null, 'margin-top')
        slot.style.height = `${Math.max(...hs, 0)}px`
        reelSteps = hs.map((_, i) => hs.slice(0, i).reduce((a, b) => a + b + gap, 0))
      } else {
        if (slot) slot.style.height = ''
        reelSteps = noteEls.map(() => 0)
      }
      last = -1
    }
    /** where an element is drawn, in the stage's px, without the transform it has from us */
    const rectIn = (el: HTMLElement) => {
      const held = el.style.transform
      el.style.transform = 'none'
      const r = el.getBoundingClientRect()
      el.style.transform = held
      const s = stage.getBoundingClientRect()
      return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }
    }

    // ---------- the scroll ----------
    let playing = false
    const progress = () => {
      if (!playing) return 1
      if (plate.hasAttribute('data-wait')) return 0
      const r = track.getBoundingClientRect()
      return clamp01(-r.top / Math.max(1, r.height - screenH()))
    }

    // ---------- each frame ----------
    let last = -1
    let lastThread = ''
    let lastLog = ''
    const place = () => {
      // rounded: a scroll resting a hair short of the end is the end (as file-to-doc.tsx decides it)
      const p = Math.round(progress() * 1e4) / 1e4
      if (p === last) return
      last = p

      // the notes: the next comes in from below as the one before goes up (hard edges, no fade)
      noteEls.forEach((_, i) => {
        if (i === 0) return
        const k = glide(span(p, NOTES_AT[i] - 0.02, NOTES_AT[i] + 0.02))
        if (p >= NOTES_AT[i] - 0.02 && (i === noteEls.length - 1 || p < NOTES_AT[i + 1] - 0.02))
          reel.style.transform = `translateY(${-lerp(reelSteps[i - 1], reelSteps[i], k).toFixed(1)}px)`
      })
      if (p < NOTES_AT[1] - 0.02) reel.style.transform = ''

      // which task session is open on the right, and how far it is
      let cur = -1
      SPANS.forEach(([open], i) => {
        if (p >= open) cur = i
      })
      stage.toggleAttribute('data-took', p >= SPANS[0][0])
      side.toggleAttribute('data-open', cur >= 0)

      let mainTokens = MAIN_K
      groups.forEach((g, i) => {
        const [open, done, landed] = SPANS[i]
        const task = tasks[i]
        const work = span(p, open + (landed - open) * 0.12, done)
        // the line in the main session that sends it out is written as it opens
        g.out?.toggleAttribute('hidden', p < open)
        // its tokens: whole lines, and the one being written in part
        const shown = work * task.log.length
        const whole = Math.floor(shown)
        const share =
          weights[i].slice(0, whole).reduce((a, b) => a + b, 0) +
          (weights[i][whole] ?? 0) * (shown - whole)
        const used = p >= done ? task.k : task.k * share
        // the card back
        const fly = span(p, done + (landed - done) * 0.25, landed)
        const home = p >= landed
        if (home) mainTokens += CARD_K
        else if (fly > 0) mainTokens += CARD_K * fly
        // the main session keeps the newest card whole, the ones before as one line
        const newer = i < tasks.length - 1 && p >= SPANS[i + 1][2] - 1e-4
        g.slot?.toggleAttribute('hidden', fly <= 0)
        g.slot?.toggleAttribute('data-short', newer || i >= 2)
        if (g.slot) g.slot.style.visibility = home ? '' : 'hidden'
        // the bar: what this session used, green while it works, grey once closed
        if (g.seg) {
          g.seg.style.setProperty('--f', (used / task.k).toFixed(4))
          g.seg.toggleAttribute('data-closed', p >= done)
          g.seg.toggleAttribute('data-on', p >= open)
        }
        setText(g.segNum, fmt(used))

        if (i !== cur) {
          g.log?.setAttribute('hidden', '')
          g.ask?.setAttribute('hidden', '')
          if (g.fly) g.fly.hidden = true
          return
        }
        // the open session: its brief on top, its log growing under it
        g.log?.removeAttribute('hidden')
        g.ask?.removeAttribute('hidden')
        g.lines.forEach((line, j) => {
          line.hidden = j >= Math.ceil(shown)
          line.toggleAttribute('data-now', j === Math.ceil(shown) - 1 && p < done)
        })
        setText(sideName, task.name)
        setText(sideK, fmt(used))
        sideState?.toggleAttribute('data-closed', p >= done)
        setText(sideState, p >= done ? t.closed : t.working)
        side.toggleAttribute('data-closed', p >= done)
        // the first brief is the one that landed from rule 3: it goes over to the session's top
        if (i === 0 && g.ask) {
          const k = glide(span(p, open, open + (done - open) * 0.12))
          if (k < 1) {
            g.ask.style.transform = 'none'
            const to = rectIn(g.ask)
            const from = rectIn(briefEl)
            const dx = (from.x + from.w / 2 - (to.x + to.w / 2)) * (1 - k)
            const dy = (from.y + from.h / 2 - (to.y + to.h / 2)) * (1 - k)
            const rot = lerp(-3, -1, k)
            // on a phone the session keeps only the brief's title: it shrinks to it on the way
            const sc = lerp(from.w / Math.max(1, to.w), 1, k)
            g.ask.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`
          } else g.ask.style.transform = ''
        }
        // the card: rises at the log's end once the work is done, then goes over to the main session
        if (g.fly && g.slot && g.log) {
          g.fly.hidden = !(p >= done && !home)
          if (!g.fly.hidden) {
            const rise = glide(span(p, done, done + (landed - done) * 0.25))
            const to = rectIn(g.slot)
            const lg = rectIn(g.log)
            // while it rises its place in the thread is not laid out yet (hidden, 0 wide): it keeps
            // its own size then, or it was squeezed to a word a line over the bar (phone review)
            g.fly.style.width = to.w > 0 ? `${to.w}px` : ''
            const h = to.h > 0 ? to.h : g.fly.offsetHeight
            const from = { x: lg.x, y: lg.y + lg.h - h * rise }
            const k = glide(fly)
            const x = lerp(from.x, to.x, k)
            const y = lerp(from.y, to.y, k)
            const rot = lerp(1.5, -1.2, k)
            // it comes up out of the log's foot (a hard edge), never down over the bar under the log
            const below = k > 0 ? 0 : Math.max(0, y + h - (lg.y + lg.h))
            g.fly.style.clipPath = below > 0.5 ? `inset(-8px -8px ${below.toFixed(1)}px -8px)` : ''
            g.fly.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`
          }
        }
      })
      setText(mainK, fmt(mainTokens + (p >= SUMMARY[1] ? CARD_K : 0)))

      // last, the main session writes the stage's summary: the file that goes on to rule 5
      const sum = span(p, SUMMARY[0], SUMMARY[1])
      summaryLine?.toggleAttribute('hidden', sum <= 0)
      stackEl.style.visibility = sum > 0 ? '' : 'hidden'
      room?.toggleAttribute('hidden', sum <= 0)
      // the thread keeps its newest lines in view: the oldest go out of it, whole lines only.
      // Measured only when what it shows changed (a reflow per row; iPhone).
      const tKey = threadRows.map((el) => (el.hidden ? 0 : el.hasAttribute('data-short') ? 1 : 2))
      const threadKey = `${playing}${tKey.join('')}${room?.style.height}`
      if (thread && threadKey !== lastThread) {
        lastThread = threadKey
        threadRows.forEach((el) => el.removeAttribute('data-off'))
        if (playing)
          for (const el of threadRows) {
            if (thread.scrollHeight <= thread.clientHeight + 1) break
            if (!el.hidden) el.setAttribute('data-off', '')
          }
      }
      // and so does the open session's log
      const well = side.querySelector<HTMLElement>('.ag-r4__well')
      const lines = cur >= 0 ? groups[cur].lines.filter((el) => !el.hidden) : []
      const logKey = `${playing}${cur}:${lines.length}`
      if (well && cur >= 0 && logKey !== lastLog) {
        lastLog = logKey
        lines.forEach((el) => el.removeAttribute('data-off'))
        const log = groups[cur].log
        if (playing)
          for (const el of lines) {
            if (!log || log.offsetHeight <= well.clientHeight + 1) break
            el.setAttribute('data-off', '')
          }
      }
      setText(stackText, file.slice(0, Math.ceil(file.length * clamp01(sum * 1.4))))
      // the summary card sits at the thread's end; it is placed in the stage itself, where
      // file-to-doc.tsx takes it from
      const anchor = summaryLine
      if (anchor) {
        const r = rectIn(anchor)
        stackEl.style.left = `${r.x + (phone ? 0 : 22)}px`
        // never past the thread's foot (on a phone the bar is right under it)
        const foot = thread ? rectIn(thread) : null
        const top = r.y + r.h + 6
        stackEl.style.top = `${foot ? Math.min(top, foot.y + foot.h - stackEl.offsetHeight) : top}px`
      }
    }

    let raf = 0
    let near = false
    const loop = () => {
      raf = 0
      place()
      if (near) raf = requestAnimationFrame(loop)
    }
    // pinned where the small viewport is tall enough (screen.ts: never innerHeight, which moves with
    // the iPhone's bar); a little hysteresis so a screen right at the edge does not flip
    const mode = () => {
      const h = screenH()
      const tall = playing ? h >= 600 : h >= 620
      const was = playing
      playing = !reducedQ.matches && tall
      stage.toggleAttribute('data-play', playing)
      track.toggleAttribute('data-pin', playing)
      if (was !== playing) measure()
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        // leaving: stand where the scroll is, so the summary is there when it goes over to rule 5
        last = -1
        place()
        if (near && !raf) raf = requestAnimationFrame(loop)
      },
      { rootMargin: '50% 0px' }
    )
    io.observe(stage)
    // the summary's room follows the card's height; read by the browser after layout, never on a frame
    const roomFit = new ResizeObserver(([e]) => {
      const h = `${(e.borderBoxSize?.[0]?.blockSize ?? stackEl.offsetHeight) + 16}px`
      if (room && room.style.height !== h) room.style.height = h
    })
    roomFit.observe(stackEl)
    const changed = () => {
      mode()
      measure()
      place()
    }
    mode()
    measure()
    void document.fonts.ready.then(changed)
    place()
    const unResize = onResize(changed)
    reducedQ.addEventListener('change', changed)
    return () => {
      io.disconnect()
      roomFit.disconnect()
      cancelAnimationFrame(raf)
      unResize()
      reducedQ.removeEventListener('change', changed)
    }
  }, [tasks, file, t])

  const total = tasks.reduce((a, task) => a + task.k, 0)
  const fmt = (n: number) => t.k.replace('{n}', String(n))
  return (
    <div ref={stageRef} className="ag-r4__stage">
      <div className="ag-r4__lead">
        <h2 className="ag-say ag-r4__say">
          {say.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </h2>
        <div className="ag-r4__notes">
          <div className="ag-r4__reel">
            {notes.map((note, i) => (
              <p key={i} className="ag-tx ag-r4__tx">
                {note}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* the main session: what it was asked, what it sent out, what came back */}
      <div className="ag-r4__chat ag-r4__main" aria-hidden="true">
        <p className="ag-r4__hd">
          <span>{t.main}</span>
          <b data-main-k>{fmt(MAIN_K)}</b>
        </p>
        <div className="ag-r4__thread">
          <p className="ag-r4__ln">
            <i>{t.you}</i> {t.stage}
          </p>
          {tasks.map((task, i) => (
            <div key={task.file} className="ag-r4__turn">
              <p className="ag-r4__ln" data-out={i}>
                <i>{t.agent}</i> {task.name} {t.out}
              </p>
              <div className="ag-slip ag-r4__card" data-slot={i} hidden>
                <b>
                  ← {task.file} {t.back}
                </b>
                {task.found && (
                  <span>
                    <em>{t.found}</em> {task.found}
                  </span>
                )}
              </div>
            </div>
          ))}
          <p className="ag-r4__ln" data-summary-line hidden>
            <i>{t.agent}</i> {t.summary}
          </p>
          {/* room for the summary card, which lies in the stage itself (file-to-doc.tsx) */}
          <div data-summary-room hidden />
        </div>
        {/* the brief as it landed from rule 3 (note-to-brief.tsx lands on it), under the first line */}
        <div className="ag-slip ag-r4__brief">
          <b>{brief}</b>
          {briefLines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      </div>

      {/* the task's own session: its brief on top, its log growing under it */}
      <div className="ag-r4__chat ag-r4__side" aria-hidden="true">
        <p className="ag-r4__hd">
          <span>
            {t.side} <span data-side-name>{tasks[tasks.length - 1]?.name}</span>{' '}
            <em data-side-state>{t.closed}</em>
          </span>
          <b data-side-k>{fmt(tasks[tasks.length - 1]?.k ?? 0)}</b>
        </p>
        {tasks.map((task, i) =>
          i === 0 ? (
            <div
              key={task.file}
              className="ag-slip ag-r4__ask ag-r4__ask--brief"
              data-ask={i}
              hidden
            >
              <b>{brief}</b>
              {briefLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
          ) : (
            <p key={task.file} className="ag-slip ag-r4__ask" data-ask={i} hidden>
              <b>{brief}</b> · {task.name}
            </p>
          )
        )}
        <div className="ag-r4__well">
          {tasks.map((task, i) => (
            <div key={task.file} className="ag-r4__log" data-log={i} hidden>
              {task.log.map((line, j) => (
                <p key={j}>{line}</p>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* the cards on their way back, over everything */}
      {tasks.map((task, i) => (
        <div
          key={task.file}
          className="ag-slip ag-r4__card ag-r4__fly"
          data-fly={i}
          aria-hidden="true"
          data-short={i >= 2 || undefined}
          hidden
        >
          <b>
            ← {task.file} {t.back}
          </b>
          {task.found && (
            <span>
              <em>{t.found}</em> {task.found}
            </span>
          )}
        </div>
      ))}

      {/* what the five task sessions used together: what one session doing all five would hold */}
      <div className="ag-r4__bar" aria-hidden="true">
        <p className="ag-r4__barhd">
          <span>{t.bar}</span>
          <span>
            <b>{t.barTotal}</b>
          </span>
        </p>
        <div className="ag-r4__segs">
          {tasks.map((task, i) => (
            <p
              key={task.file}
              className="ag-r4__seg"
              data-seg={i}
              style={{ flexGrow: task.k / total }}
            >
              <span className="ag-r4__fill" />
              <span className="ag-r4__segl">
                {task.name}
                <b>{fmt(task.k)}</b>
              </span>
            </p>
          ))}
        </div>
      </div>

      {/* the stage's summary; file-to-doc.tsx takes it over to rule 5 */}
      <p className="ag-slip ag-r4__stack" data-stack="1" aria-hidden="true">
        <span data-text>{file}</span>
      </p>
    </div>
  )
}
