'use client'

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { useTranslations } from 'next-intl'

import {
  AspectPreviewEditor,
  type AspectPreviewValue,
  type AspectRatioConfig,
  DEFAULT_ASPECT_RATIOS,
} from 'payload-plugin-aspect-preview/playground'

import { screenH } from '@/components/agents/screen'
import { Rise, riseAt } from '@/components/ui/rise'
import { useReveal } from '@/hooks/use-reveal'

import './aspect-demo.css'

/**
 * Photos from Unsplash (via Lorem Picsum, Unsplash licence), each with its subject off the middle,
 * and the subject as the starting focal point (percent of the photo). One is picked at random.
 */
const PHOTOS = [
  { src: '/images/demo/street.jpg', name: 'street-crossing.jpg', x: 58, y: 52 },
  { src: '/images/demo/pug.jpg', name: 'pug-in-a-blanket.jpg', x: 49, y: 20 },
  { src: '/images/demo/walruses.jpg', name: 'walruses.jpg', x: 82, y: 40 },
  { src: '/images/demo/waterfall.jpg', name: 'waterfall.jpg', x: 50, y: 85 },
  { src: '/images/demo/sunglasses.jpg', name: 'meadow-portrait.jpg', x: 55, y: 40 },
  { src: '/images/demo/lioness.jpg', name: 'lioness.jpg', x: 49, y: 42 },
] as const

export interface DemoPhoto {
  src: string
  name: string
  x: number
  y: number
}

const REPO_URL = 'https://github.com/s-kolbusz/payload-plugin-aspect-preview'
const NPM_COMMAND = 'npm i payload-plugin-aspect-preview'

/**
 * The plugin's default ratios with its `overlays` turned on, so the demo also shows where a
 * site lays text over the photo: bands fixed to the frame while the image moves under them.
 * Values as in the plugin's own dev app and README.
 */
const RATIOS: AspectRatioConfig[] = DEFAULT_ASPECT_RATIOS.map((ratio) => {
  if (ratio.ratio === '4:3')
    return {
      ...ratio,
      overlays: [
        { label: 'Chips', edge: 'top', min: 0.12 },
        { label: 'Title + price', edge: 'bottom', min: 0.22, max: 0.4 },
      ],
    }
  if (ratio.ratio === '16:9')
    return { ...ratio, overlays: [{ label: 'Headline', edge: 'left', min: 0.35, max: 0.5 }] }
  if (ratio.ratio === '9:16')
    return { ...ratio, overlays: [{ label: 'Caption', edge: 'bottom', min: 0.15, max: 0.3 }] }
  return ratio
})

const startValue = (list: readonly DemoPhoto[], index: number): AspectPreviewValue => ({
  focal: { x: list[index].x, y: list[index].y },
})

/**
 * Act 3, first scene: the aspect-preview plugin itself, running here without Payload.
 * The editor is the published package (`payload-plugin-aspect-preview/playground`), only
 * themed in the site's paper and ink; nothing about its behaviour is reimplemented here.
 * It mounts when the scene comes near, so its photo does not load with the hero.
 */
export function AspectDemo({
  photos,
  ratios = RATIOS,
  still = false,
}: {
  /** a page's own photos, the first shown first (the home page picks one of its six at random) */
  photos?: readonly DemoPhoto[]
  /** the ratios the editor previews; the plugin's defaults with overlays unless a page names its own */
  ratios?: AspectRatioConfig[]
  /** no growth on the scroll: a page that lands a photo on the editor needs it to hold still */
  still?: boolean
} = {}) {
  const list: readonly DemoPhoto[] = photos ?? PHOTOS
  const t = useTranslations('aspectDemo')
  const sectionRef = useRef<HTMLElement>(null)
  const headRef = useRef<HTMLElement>(null)
  const toolsRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  // the texts rise from under their lines as the scene comes up; the buttons under the window when they do
  useReveal(headRef)
  useReveal(toolsRef, { at: 0.95, back: 1 })
  const [near, setNear] = useState(false)
  const [photo, setPhoto] = useState(0)
  const [own, setOwn] = useState<{ url: string; name: string } | null>(null)
  const ownUrl = own?.url ?? null
  const [value, setValue] = useState<AspectPreviewValue>(() => startValue(list, 0))

  useEffect(() => {
    const el = sectionRef.current
    if (!el || near) return
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        const first = photos ? 0 : Math.floor(Math.random() * list.length)
        setPhoto(first)
        setValue(startValue(list, first))
        setNear(true)
      },
      { rootMargin: '100% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [near, photos, list])

  // a picked photo never leaves the browser: shown through a blob: URL, revoked when replaced
  useEffect(() => {
    if (!ownUrl) return
    return () => URL.revokeObjectURL(ownUrl)
  }, [ownUrl])

  const nextPhoto = () => {
    const next = ownUrl ? photo : (photo + 1) % list.length
    setOwn(null)
    setPhoto(next)
    setValue(startValue(list, next))
  }

  const src = ownUrl ?? list[photo].src
  const fileName = own?.name ?? list[photo].name

  // the photo's size: its shape caps the editor's width (a portrait photo stays on screen)
  // and the upload row of the admin wireframe shows it, as Payload does
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const ratio = size ? size.w / size.h : null
  useEffect(() => {
    if (!near) return
    let live = true
    const img = new Image()
    img.onload = () => live && setSize({ w: img.naturalWidth, h: img.naturalHeight })
    img.src = src
    return () => {
      live = false
    }
  }, [near, src])

  // On a desktop the whole admin window is shown at most 78% of the screen's height (the owner
  // wants it to sit comfortably on the screen): it is drawn at
  // its natural size and zoomed down to fit, like a preview of the real thing. CSS zoom (not a
  // transform) so the plugin's pointer maths stays right.
  const adminRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = adminRef.current
    if (!el) return
    const fit = () => {
      // measured at full size: the scroll's growth (below) is only a transform on the wrapper
      const wrap = el.parentElement
      const grown = wrap?.style.transform ?? ''
      if (wrap) wrap.style.transform = ''
      fitNow()
      if (wrap) wrap.style.transform = grown
    }
    const fitNow = () => {
      // touch screens (tablets too) show it at its natural size, as phones do: zoomed to the height of
      // a landscape tablet it was too small to use, and Safari's toolbar, showing and hiding while
      // scrolling, changed that height and re-zoomed it all the time (owner's iPad video, 2026-11-18)
      if (window.innerWidth <= 900 || matchMedia('(pointer: coarse)').matches) {
        el.style.zoom = ''
        el.style.width = ''
        return
      }
      // a fixed layout width: under zoom an auto width would grow to fill the column and the
      // window's height would no longer shrink with it
      el.style.width = ''
      el.style.zoom = ''
      el.style.width = `${el.parentElement?.clientWidth ?? el.clientWidth}px`
      // the photo's cap in px (not screen units), so the whole window scales evenly with the zoom
      el.style.setProperty('--apd-cap', `${Math.round(screenH() * 0.62)}px`)
      // one screen holds the window and the photo buttons under it; the small viewport, so the
      // browser's bar coming and going on a phone or iPad does not resize the editor mid-scroll
      const tools = el.closest('.apd')?.querySelector<HTMLElement>('.apd-tools')
      const target = Math.min(screenH() * 0.78, screenH() * 0.9 - (tools?.offsetHeight ?? 44) - 32)
      let z = 1
      for (let k = 0; k < 3; k++) {
        el.style.zoom = String(z)
        const h = el.getBoundingClientRect().height
        z = Math.min(1, z * (target / h))
      }
      el.style.zoom = String(z)
    }
    fit()
    const img = el.querySelector('.focal-editor img')
    img?.addEventListener('load', fit)
    window.addEventListener('resize', fit)
    return () => {
      img?.removeEventListener('load', fit)
      window.removeEventListener('resize', fit)
    }
  }, [near, size])

  // the window comes up a little smaller and grows to its size with the scroll, while the texts above
  // rise in; once in place it carries no transform at all, so the plugin's own pointer maths is untouched
  useEffect(() => {
    const el = editorRef.current
    if (!el || still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const grow = () => {
      frame = 0
      const top = el.getBoundingClientRect().top
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.75)))
      const k = 1 - (1 - p) ** 3
      el.style.transform = p >= 1 ? '' : `scale(${(0.88 + 0.12 * k).toFixed(4)})`
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(grow)
    }
    grow()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      el.style.transform = ''
    }
  }, [still])

  return (
    <section ref={sectionRef} id="aspect-preview" className="apd" aria-labelledby="apd-title">
      <header ref={headRef} className="apd-head">
        <p className="apd-label">
          <Rise text={t('label')} />
        </p>
        <h2 id="apd-title" className="apd-lead">
          <Rise text={t('question')} at={0.12} />
        </h2>
        <p className="apd-how rv-b" style={riseAt(0.42)}>
          {t('how')}
        </p>
      </header>

      <div
        ref={editorRef}
        className="apd-editor"
        style={ratio ? ({ '--apd-ratio': ratio } as CSSProperties) : undefined}
      >
        {/* A wireframe of the Payload admin's media edit view around the plugin, laid out as
            Payload 3 lays it out: everything but the plugin's field is a drawing, out of the tab
            order and the accessibility tree. */}
        <div ref={adminRef} className="apd-admin">
          <aside className="apd-admin__nav" inert aria-hidden="true">
            <span className="apd-admin__group">Collections</span>
            <span>Users</span>
            <span className="is-on">Media</span>
            <span>Pages</span>
            <span>Posts</span>
            <span className="apd-admin__group">Globals</span>
            <span>Header</span>
            <span>Footer</span>
            <span className="apd-admin__logout">Log out</span>
          </aside>
          <div className="apd-admin__main">
            <div className="apd-admin__bar" inert aria-hidden="true">
              <span className="apd-admin__crumbs">
                <span className="apd-admin__mark" />
                <i>/</i> Media <i>/</i> {fileName}
              </span>
              <span className="apd-admin__avatar" />
            </div>
            <div className="apd-admin__doc">
              <div className="apd-admin__head" inert aria-hidden="true">
                <p className="apd-admin__title">{fileName}</p>
                <div className="apd-admin__tabs">
                  <span className="is-on">Edit</span>
                  <span>API</span>
                </div>
                <div className="apd-admin__controls">
                  <span>
                    Last modified <b>just now</b> · Created <b>just now</b>
                  </span>
                  <span className="apd-admin__save">Save</span>
                </div>
              </div>
              <div className="apd-admin__fields">
                <div inert aria-hidden="true">
                  <div className="apd-admin__upload">
                    <span
                      className="apd-admin__thumb"
                      style={{ backgroundImage: `url("${src}")` }}
                    />
                    <span>
                      {fileName}
                      <br />
                      <i>{size ? `${size.w}x${size.h}` : ''} · image/jpeg</i>
                    </span>
                    <span className="apd-admin__chip">Preview Sizes</span>
                  </div>
                  <span className="apd-admin__label">Alt</span>
                  <span className="apd-admin__input">{t('alt')}</span>
                </div>
                {near ? (
                  <AspectPreviewEditor
                    src={src}
                    alt={t('alt')}
                    aspectRatios={ratios}
                    value={value}
                    onChange={setValue}
                    className="apd-theme"
                  />
                ) : (
                  <div className="apd-wait" aria-hidden="true" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div ref={toolsRef} className="apd-tools">
        <button type="button" className="apd-door rv-b" style={riseAt(0)} onClick={nextPhoto}>
          {t('another')} <span aria-hidden="true">↻</span>
        </button>
        <label className="apd-door rv-b" style={riseAt(0.1)}>
          {t('own')}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              setOwn({ url: URL.createObjectURL(file), name: file.name })
              setValue({ focal: { x: 50, y: 50 } })
            }}
          />
        </label>
        <span className="apd-note rv-b" style={riseAt(0.2)}>
          {t('stays')}
        </span>
        <span className="apd-get rv-b" style={riseAt(0.3)}>
          <code>{NPM_COMMAND}</code>
          <a href={REPO_URL} target="_blank" rel="noopener" className="apd-door">
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </span>
      </div>
    </section>
  )
}
