import type { CSSProperties } from 'react'

import { getTranslations } from 'next-intl/server'
import Image from 'next/image'

import type { AspectRatioConfig } from 'payload-plugin-aspect-preview/playground'

import { DarkBar } from '@/components/agents/dark-bar'
import { AspectDemo } from '@/components/sections/aspect-demo'
import {
  type Fact,
  SubpageEnd,
  SubpageFrame,
  SubpageOpen,
} from '@/components/subpage/subpage-frame'
import { nextSubpage } from '@/data/subpages'

import { AspectMotion } from './aspect-motion'
import { CopyCommand } from './copy-command'
import { FocalScene, GraphScene, ZoneScene } from './decision-scenes'
import { FrameWalk } from './frame-walk'
import { JumpLink } from './jump-link'
import { OriginFlight } from './origin-flight'
import { HEADLINE, PHOTO } from './photo'

import './aspect.css'

export const REPO_URL = 'https://github.com/s-kolbusz/payload-plugin-aspect-preview'
export const NPM_URL = 'https://www.npmjs.com/package/payload-plugin-aspect-preview'
const INSTALL = 'npm i payload-plugin-aspect-preview'

/** the plugin's own quick start and overlay config, as the README gives them */
const CONFIG = `import { aspectPreviewPlugin } from 'payload-plugin-aspect-preview'

export default buildConfig({
  plugins: [
    aspectPreviewPlugin({
      collections: ['media'],
      aspectRatios: [
        { name: 'Homepage hero', ratio: '21:9', width: 21, height: 9 },
        { name: 'Product card', ratio: '1:1', width: 1, height: 1 },
        { name: 'Mobile feature', ratio: '9:16', width: 9, height: 16 },
      ],
    }),
  ],
})`

const OVERLAYS = `overlays: [
  { label: 'Chips', edge: 'top',
    min: 0.12 },
  { label: 'Title + price', edge: 'bottom',
    min: 0.22, max: 0.4 },
]`

/** decision 1 in numbers: a crop from 20% to 100% of the width, the focal point at 30% of the photo */
const FOCAL = `crop     x 20%  width 80%
0.1.0    focalX = 30     // share of the whole photo
0.2.0    focalX = 12.5   // (30 − 20) / 80, share of the cropped image`

const PLAYGROUND = `import { AspectPreviewEditor } from 'payload-plugin-aspect-preview/playground'`

/** the three tests of the import-graph check, as they are named in playground-graph.spec.ts */
const GRAPH_TESTS = [
  'reaches no Payload package from the source',
  'still sees Payload from the Payload field component',
  'reaches no Payload package from the built dist',
]

const REQUIREMENTS = ['Payload ^3.85', 'React ^19', 'Node ≥ 20.9', 'MIT']

const RELEASES = [
  { v: '0.1.0', date: '2026-07-11' },
  { v: '0.2.0', date: '2026-07-12' },
  { v: '0.2.2', date: '2026-09-13' },
  { v: '0.2.3', date: '2026-09-28' },
  { v: '0.3.0', date: '2026-11-02' },
  { v: '0.4.0', date: '2026-11-17' },
]

/** the README's three ratios, with the text each layout puts over the photo, for the live editor */
const DEMO_RATIOS: AspectRatioConfig[] = [
  {
    name: 'Homepage hero',
    ratio: '21:9',
    width: 21,
    height: 9,
    overlays: [{ label: HEADLINE.label, edge: 'bottom', min: HEADLINE.min, max: HEADLINE.max }],
  },
  {
    name: 'Product card',
    ratio: '1:1',
    width: 1,
    height: 1,
    overlays: [{ label: 'Title + price', edge: 'bottom', min: 0.22, max: 0.4 }],
  },
  {
    name: 'Mobile feature',
    ratio: '9:16',
    width: 9,
    height: 16,
    overlays: [{ label: 'Caption', edge: 'bottom', min: 0.15, max: 0.3 }],
  },
]
// the editor starts where the walk ends: the focal point that keeps him clear of the headline
const DEMO_PHOTOS = [{ src: PHOTO.src, name: PHOTO.name, ...PHOTO.clear }]

const at = (i: number) => ({ '--i': i }) as CSSProperties

export async function AspectPage({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'aspectPage' })
  const ts = await getTranslations({ locale, namespace: 'subpages' })
  const origin = t.raw('origin_fact') as { key: string; value: string }
  // the second fact points down the page to where the plugin came from
  const facts: Fact[] = (t.raw('facts') as Fact[]).toSpliced(1, 1, {
    key: origin.key,
    value: <JumpLink to="zakofy">{origin.value} ↓</JumpLink>,
  })
  const steps = t.raw('walk_steps') as string[]
  const releases = t.raw('releases') as { v: string; line: string }[]
  const faq = t.raw('faq') as { q: string; a: string }[]
  const next = nextSubpage('aspect-preview')
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <SubpageFrame name="aspect-preview" className="apx">
      <DarkBar />
      {/* the first screen stands under the walk's stage, which spreads its ink out of the photo */}
      <div className="apx-head">
        <SubpageOpen
          label={t('open_label')}
          title={t('open_title')}
          line={
            <>
              {t('open_line')}
              <span className="apx-links">
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  {t('links.github')} ↗
                </a>
                <a href={NPM_URL} target="_blank" rel="noopener noreferrer">
                  {t('links.npm')} ↗
                </a>
              </span>
            </>
          }
          facts={facts}
          object={
            <figure className="apx-open-photo">
              <Image
                src="/images/aspect/fisherman.webp"
                alt={t('photo_alt')}
                width={2000}
                height={1125}
                sizes="(max-width: 899px) 90vw, 45vw"
                priority
              />
              <span className="apx-cross" aria-hidden="true" />
              <figcaption>fisherman.webp · 2000 × 1125 · {t('photo_whole')}</figcaption>
            </figure>
          }
        />

        <FrameWalk lines={steps} open=".apx-open-photo" demo=".apx-demo" />
      </div>

      <div className="apx-demo ag-plate" data-sp-stop>
        <AspectDemo photos={DEMO_PHOTOS} ratios={DEMO_RATIOS} still />
      </div>

      {/* each section stands once read to its end, and the next comes up over it */}
      <div className="apx-stack">
        <section id="zakofy" className="apx-origin" data-sp-stop data-sheet data-reveal>
          <div className="apx-origin__text">
            <h2 className="apx-h2">{t('origin_title')}</h2>
            {(t.raw('origin_text') as string[]).map((p) => (
              <p key={p}>{p}</p>
            ))}
            <a
              className="apx-more"
              href="https://zakofy.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              zakofy.com ↗
            </a>
          </div>
          <figure className="apx-shot apx-shot--hero">
            <Image
              src="/images/aspect/zakofy-hero.webp"
              alt=""
              width={1360}
              height={665}
              sizes="(max-width: 899px) 90vw, 50vw"
            />
            <figcaption>{t('origin_cap_hero')}</figcaption>
          </figure>
          <OriginFlight
            tile=".apx-demo .focal-preview__card-frame[aria-label$='Homepage hero']"
            shot=".apx-shot--hero"
          />
          <figure className="apx-shot apx-shot--cards" data-depth="0.12">
            <Image
              data-crop
              src="/images/aspect/zakofy-tours.webp"
              alt=""
              width={1360}
              height={745}
              sizes="(max-width: 899px) 90vw, 50vw"
            />
            <figcaption>{t('origin_cap_cards')}</figcaption>
          </figure>
        </section>

        <section className="apx-dec" data-dark data-sp-stop data-sheet data-reveal>
          <h2 className="apx-h2">{t('decisions_title')}</h2>
          <article className="apx-dec__row">
            <span className="apx-rule" aria-hidden="true" />
            {/* the version stands deep behind the row while the row passes over it */}
            <span className="apx-dec__num" aria-hidden="true">
              <span>0.2.0</span>
            </span>
            <div className="apx-dec__text">
              <p className="apx-ver">0.2.0</p>
              <h3>{t('d1.title')}</h3>
              <p>{t('d1.text')}</p>
            </div>
            <div className="apx-dec__show">
              <FocalScene />
              {/* the line of the code the scene stands at is marked behind it */}
              <div className="apx-codebox">
                <span className="apx-codebox__mark" data-mark="1:2" aria-hidden="true" />
                {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a code block that scrolls sideways must take keyboard focus */}
                <pre className="apx-code" tabIndex={0}>
                  {FOCAL}
                </pre>
              </div>
            </div>
          </article>
          <article className="apx-dec__row">
            <span className="apx-rule" aria-hidden="true" />
            <span className="apx-dec__num" aria-hidden="true">
              <span>0.3.0</span>
            </span>
            <div className="apx-dec__text">
              <p className="apx-ver">0.3.0</p>
              <h3>{t('d2.title')}</h3>
              <p>{t('d2.text')}</p>
              {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a code block that scrolls sideways must take keyboard focus */}
              <pre className="apx-code" tabIndex={0}>
                {OVERLAYS}
              </pre>
            </div>
            <div className="apx-dec__show">
              <ZoneScene />
            </div>
          </article>
          <article className="apx-dec__row">
            <span className="apx-rule" aria-hidden="true" />
            <span className="apx-dec__num" aria-hidden="true">
              <span>0.4.0</span>
            </span>
            <div className="apx-dec__text">
              <p className="apx-ver">0.4.0</p>
              <h3>{t('d3.title')}</h3>
              <p>{t('d3.text')}</p>
            </div>
            <div className="apx-graph">
              <GraphScene />
              {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a code block that scrolls sideways must take keyboard focus */}
              <pre className="apx-code" tabIndex={0}>
                {PLAYGROUND}
              </pre>
              <ul>
                {GRAPH_TESTS.map((name, i) => (
                  <li key={name} style={at(i)}>
                    <span aria-hidden="true" data-tick>
                      ✓
                    </span>{' '}
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </section>

        <section className="apx-install" data-sp-stop data-sheet data-reveal>
          <div className="apx-install__text">
            <h2 className="apx-h2">{t('install_title')}</h2>
            <p>{t('install_text')}</p>
            <CopyCommand command={INSTALL} copy={t('links.copy')} copied={t('links.copied')} />
            <p className="apx-req">{REQUIREMENTS.join(' · ')}</p>
            <p className="apx-links">
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                {t('links.github')} ↗
              </a>
              <a href={NPM_URL} target="_blank" rel="noopener noreferrer">
                {t('links.npm')} ↗
              </a>
            </p>
          </div>
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a code block that scrolls sideways must take keyboard focus */}
          <pre className="apx-code apx-code--big" tabIndex={0}>
            {CONFIG}
          </pre>
        </section>

        <section className="apx-rel" data-sp-stop data-sheet data-reveal>
          <h2 className="apx-h2">{t('releases_title')}</h2>
          {/* a timeline: one line runs down, and each release comes in as the line reaches it */}
          <div className="apx-rel__list">
            <span className="apx-rel__axis" aria-hidden="true" />
            <ol>
              {RELEASES.map((r) => (
                <li key={r.v}>
                  <span className="apx-rel__rule" aria-hidden="true" />
                  <span className="apx-rel__dot" aria-hidden="true" />
                  <span className="apx-ver">{r.v}</span>
                  <time dateTime={r.date}>{date.format(new Date(`${r.date}T12:00:00Z`))}</time>
                  <span>{releases.find((x) => x.v === r.v)?.line}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="apx-faq" data-sp-stop data-reveal>
          <h2 className="apx-h2">{t('faq_title')}</h2>
          <dl>
            {faq.map((item) => (
              <div key={item.q}>
                <dt>{item.q}</dt>
                {/* the answer comes after its question, calmer: written out line by line */}
                <dd>{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <AspectMotion />

      <SubpageEnd
        next={
          next && {
            href: next.href,
            built: next.built,
            title: ts(`${next.key}.title`),
            tail: ts(`${next.key}.tail`),
            line: ts(`${next.key}.line`),
          }
        }
        peek={
          next && (
            // a glimpse of the next page as it opens: About starts on paper, so the card is paper too
            // and its question grows into About's title when the reader goes through
            <div className="apx-peek">
              <p className="sp-label">
                {ts(`${next.key}.title`)}
                {ts(`${next.key}.tail`)}
              </p>
              <p className="apx-peek__q">{ts(`${next.key}.peek`)}</p>
            </div>
          )
        }
      />
    </SubpageFrame>
  )
}
