import type { CSSProperties, ReactNode } from 'react'

import { getTranslations } from 'next-intl/server'
import Image from 'next/image'

import { SubpageEnd, SubpageFrame } from '@/components/subpage/subpage-frame'
import { nextSubpage } from '@/data/subpages'

import { HomeStory } from './home-story'
import { PartStory } from './part-story'
import { PillOpens } from './pill-opens'
import { PrintOpens } from './print-opens'
import { PrintSentence } from './print-sentence'
import { Piece, rise, type Wave } from './rise'
import { Stop } from './stop'

import './about.css'

/** the plugin on npm (the same address the menu links to) */
const ASPECT_NPM = 'https://www.npmjs.com/package/payload-plugin-aspect-preview'

const n = (i: number) => ({ '--n': i }) as CSSProperties

/** a photo capsule inside a heading; until the photos come, a hatched stand-in that says what goes there */
function Pill({
  children,
  from,
  photo,
  print,
  tilt = 'l',
  toScreen,
}: {
  children: ReactNode
  /** this pill opens into the photo band below its heading (direction A) */
  from?: boolean
  /** this pill opens into the Home Assistant screen (direction A, board A frame 4) */
  toScreen?: boolean
  /** this pill is a slice of the print head photo, printed into it layer by layer (print-opens.tsx) */
  print?: boolean
  photo?: string
  tilt?: 'l' | 'r'
}) {
  return (
    <Piece pill>
      <span
        className="ab-pill"
        data-ab-from={from ? '' : undefined}
        data-ab-to-screen={toScreen ? '' : undefined}
        data-ab-print={print ? '' : undefined}
        data-tilt={tilt}
        role="img"
        aria-label={String(children)}
        style={photo ? { backgroundImage: `url(${photo})` } : undefined}
      />
    </Piece>
  )
}

/** the row of panels on the stone wall, cut from the front photo of the fence */
const FENCE_PILL = '/images/about/fence-pill.webp'
/** where fence-pill.webp lies in the band's photos, as x,y,w,h shares: in fence-front.webp (470, 260,
 * 940 x 260 of 2000 x 570) and in the whole front photo it was cut from (that strip starts at y 560
 * of 1333), which phones show so the band is not a thin strip */
const FENCE_CROP_WIDE = `0.235,${260 / 570},0.47,${260 / 570}`
const FENCE_CROP_WHOLE = `0.235,${820 / 1333},0.47,${260 / 1333}`
/** the printer's gantry from the front: the green head and mounts and the purple hinge, all printed by
 * me (the owner picked this cut, 30.11) */
const PRINT_PILL = '/images/about/printer-pill.webp'
/** where printer-pill.webp lies in printer-front.webp, as x,y,w,h shares: 260, 660, 980 x 272 of the
 * 1500 x 2000 original (docs/design/materialy/2026-11-30-drukarka/drukarka-front.jpg) */
const PRINT_CROP = `${260 / 1500},${660 / 2000},${980 / 1500},${272 / 2000}`
/** the view of the front photo that the close-up of the head shows, as x,y,w,h shares (639, 575,
 * 300 x 400 of 1500 x 2000, the same 3:4 as both photos): the camera moves in on it (print-opens.tsx) */
const PRINT_HEAD = `${639 / 1500},${575 / 2000},${300 / 1500},${400 / 2000}`
/** how long the printer part stands still, in screens (stop.tsx): the photo, the story with the move
 * in on the head, the decision and the price, one after another */
const PRINT_STOP = 1.5
/** the grid-to-house flow from the owner's Home Assistant energy dashboard */
const ENERGY_PILL = '/images/about/energy-pill.webp'
/** the plugin's crop previews for several aspect ratios, from its README screenshot */
const ASPECT_PILL = '/images/about/aspect-pill.webp'
/** an Airchos stop hook result (a check passing, a test failing), from its docs */
const AIRCHOS_PILL = '/images/about/airchos-pill.webp'

/** a fact's old label and note, set small beside its last word */
function Note({ label, note }: { label: string; note: string }) {
  return (
    <span className="ab-note">
      <b>{label}</b> {note}
    </span>
  )
}

/**
 * the last word of a phrase, kept on one line with what follows it (a note); a plain function, not a
 * component, so the wave counts its words in reading order
 */
function tail(text: string, wave: Wave, note?: { label: string; note: string }) {
  const at = text.lastIndexOf(' ')
  return (
    <>
      {at > 0 && rise(text.slice(0, at), wave)}{' '}
      <span className="ab-nw">
        {rise(at > 0 ? text.slice(at + 1) : text, wave)}
        {note && (
          <Piece i={wave.n++}>
            <Note {...note} />
          </Piece>
        )}
      </span>
    </>
  )
}

/** a pill's place in the first screen's wave: it opens when the words reach it */
const at = (wave: Wave) => ({ '--i': wave.n++ }) as CSSProperties

/**
 * The first screen (owner, 2026-11-27, Fable's board B "one paragraph"): no object beside the title and
 * no empty half. The title runs straight on into the four facts as one Mattone paragraph; each fact's
 * old label hangs small beside it, and pills in the sentence stand for the parts below (fence and the
 * Home Assistant tiles, the printer, the readout, the plugin), the same grammar as the parts' own
 * headings. The line and the label sit at the bottom.
 *
 * Its motion (owner, 2026-11-30): the title and the facts are one sentence, so they come in as one wave,
 * word after word in reading order, each word rising out of its own line; a pill opens when the wave
 * reaches it, a label rises with its word. The only motion on the page that plays by itself, because
 * this screen is there before any scrolling.
 */
function AboutOpen({
  title,
  line,
  label,
  facts,
  words: w,
  apps,
  read,
}: {
  title: string
  line: string
  label: string
  facts: { label: string; note: string }[]
  words: Record<
    'from' | 'job' | 'home' | 'printer' | 'cars' | 'plugin' | 'airchos' | 'fence' | 'k1',
    string
  >
  apps: string[]
  read: string[]
}) {
  const [from, job, off, work] = facts
  const tile = ['#f2a53a', '#3d6fd6', '#fbf9f4', '#e04f3e', '#2f9e8f']
  const wave: Wave = { n: 0 }
  return (
    <section className="ab-open" data-sp-stop>
      <div className="ab-para">
        <h1 className="ab-para__t" data-door-title>
          {rise(title, wave)}
        </h1>{' '}
        <p className="ab-para__f">
          <span className="ab-ph">{tail(`${w.from}.`, wave, from)}</span>{' '}
          <span className="ab-ph">{tail(`${w.job}.`, wave, job)}</span>{' '}
          <span className="ab-ph">
            <span className="ab-nw">
              {rise(w.home, wave)}{' '}
              <span
                className="ab-pp ab-pp--photo"
                role="img"
                aria-label={w.fence}
                style={{ ...at(wave), backgroundImage: `url(${FENCE_PILL})` }}
              />
              <span className="ab-pha" role="img" aria-label={apps.join(', ')} style={at(wave)}>
                {tile.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              {rise(',', wave)}
            </span>
          </span>{' '}
          <span className="ab-ph">
            <span className="ab-nw">
              {rise(w.printer, wave)}{' '}
              {/* the same slice of the printer as the printer part's heading (owner, 2026-12-01:
                  the stand-in hatching read as an empty pill) */}
              <span
                className="ab-pp ab-pp--photo"
                data-tilt="r"
                role="img"
                aria-label={w.k1}
                style={{ ...at(wave), backgroundImage: `url(${PRINT_PILL})` }}
              />
              {rise(',', wave)}
            </span>
          </span>{' '}
          <span className="ab-ph">
            <span className="ab-nw">
              {rise(w.cars, wave)}{' '}
              <span className="ab-prd" aria-hidden="true" style={at(wave)}>
                <span>
                  {read.map((row, i) => (
                    <span key={i} data-row={i}>
                      {row.trim()}
                    </span>
                  ))}
                </span>
              </span>
              {rise('.', wave)}
              <Piece i={wave.n++}>
                <Note {...off} />
              </Piece>
            </span>
          </span>{' '}
          <span className="ab-ph">
            <span className="ab-nw">
              {rise(w.plugin, wave)}{' '}
              <a
                href={ASPECT_NPM}
                className="ab-pn"
                target="_blank"
                rel="noopener noreferrer"
                style={at(wave)}
              >
                aspect-preview
              </a>
              {rise(',', wave)}
            </span>
          </span>{' '}
          <span className="ab-ph">{tail(`${w.airchos}.`, wave, work)}</span>
        </p>
      </div>
      <div className="ab-open__foot" style={at(wave)}>
        <p className="ab-open__line">{line}</p>
        <p className="sp-label ab-open__label">{label}</p>
      </div>
    </section>
  )
}

/**
 * About ("Kim jestem"), scenario 2, approved 2026-11-27: how I learn. Every path is a question, the
 * path itself with its own proof, and a decision in one plain sentence. The four decisions are four
 * different endings: it stayed, it was set aside, no answer yet, the same with a client. Each path
 * moves the way its own thing works (the hardware and the screen at two speeds, the printer printed in,
 * names coming in as doors); the motion runs on the scroll in CSS, with no script per frame. The
 * liquid lives on the first screen only and is never a full stop.
 */
export async function AboutPage({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'aboutPage' })
  const ts = await getTranslations({ locale, namespace: 'subpages' })

  const next = nextSubpage('about')
  // every text below rises with the scroll, a heading line by line, a paragraph line by line and more
  // calmly, a decision as one piece (about.css, "one motion per text"); the tags wrap their own words
  const rich = { b: (chunks: ReactNode) => <b>{rise(chunks)}</b> }
  const tx = (key: Parameters<typeof t.rich>[0]) => rise(t.rich(key, rich))
  // the long headings with photo capsules inside the sentence (owner, 2026-11-27: keep them)
  const say = {
    nw: (chunks: ReactNode) => <span className="ab-nw">{rise(chunks)}</span>,
    pill: (chunks: ReactNode) => <Pill>{chunks}</Pill>,
    fence: (chunks: ReactNode) => (
      <Pill from photo={FENCE_PILL}>
        {chunks}
      </Pill>
    ),
    energy: (chunks: ReactNode) => (
      <Pill photo={ENERGY_PILL} toScreen>
        {chunks}
      </Pill>
    ),
  }
  const sayR = {
    ...say,
    pill: (chunks: ReactNode) => <Pill tilt="r">{chunks}</Pill>,
    print: (chunks: ReactNode) => (
      <Pill photo={PRINT_PILL} print tilt="r">
        {chunks}
      </Pill>
    ),
  }
  const sayWork = {
    ...sayR,
    aspect: (chunks: ReactNode) => (
      <Pill photo={ASPECT_PILL} tilt="r">
        {chunks}
      </Pill>
    ),
    airchos: (chunks: ReactNode) => (
      <Pill photo={AIRCHOS_PILL} tilt="r">
        {chunks}
      </Pill>
    ),
  }
  const apps = t('home.apps').split('|')
  const read = t('cars.read').split('|')
  // cars: the capsule is the readout in miniature, as on the first screen; the readout window grows
  // out of it (part-story.tsx)
  const sayCars = {
    ...say,
    pill: (chunks: ReactNode) => (
      <Piece pill>
        <span
          className="ab-pill ab-pill--read"
          data-ab-read=""
          role="img"
          aria-label={String(chunks)}
        >
          <span aria-hidden="true">
            {read.slice(0, 4).map((row, i) => (
              <span key={i} data-row={i}>
                {row.trim()}
              </span>
            ))}
          </span>
        </span>
      </Piece>
    ),
  }

  return (
    <SubpageFrame name={t('name')} className="ab">
      <AboutOpen
        title={t('title')}
        line={t('line')}
        label={t('label')}
        facts={(['from', 'job', 'off', 'work'] as const).map((k) => ({
          label: t(`facts.${k}`),
          note: t(`facts.${k}_n`),
        }))}
        words={{
          from: t('facts.from_v'),
          job: t('facts.job_v'),
          home: t('open.home'),
          printer: t('open.printer'),
          cars: t('open.cars'),
          plugin: t('open.plugin'),
          airchos: t('open.airchos'),
          fence: t('open.fence'),
          k1: t('open.k1'),
        }}
        apps={apps}
        read={read.slice(0, 4)}
      />

      {/* home: the vendors' apps run together into one Home Assistant dashboard */}
      <section className="ab-path ab-home" data-sp-stop data-sp-name={t('parts.home')}>
        {/* held still on wider screens while the part tells itself one thing at a time (stop.tsx) */}
        <div className="ab-stop">
          <div className="ab-stage">
            <Stop />
            <h2 className="ab-q ab-say">{rise(t.rich('home.say', say))}</h2>
            <div className="ab-home__body">
              <div className="ab-home__text">
                <p className="ab-tx">{tx('home.p1')}</p>
                <p className="ab-tx">{tx('home.p2')}</p>
              </div>
              <div className="ab-merge">
                <PillOpens />
                <HomeStory />
                {/* the fence head on (on phones the whole house with it), the photo that flies out of
                the heading's pill and lands here (board A, frames 2 to 4); then the same fence
                from the drone: the panels set in a zig-zag */}
                <Image
                  src="/images/about/fence-front.webp"
                  alt={t('home.photo1')}
                  width={2000}
                  height={570}
                  sizes="(max-width: 700px) 100vw, 55vw"
                  className="ab-fence ab-fence--front"
                  data-crop={FENCE_CROP_WIDE}
                />
                <Image
                  src="/images/about/fence-whole.webp"
                  alt={t('home.photo1')}
                  width={1200}
                  height={800}
                  sizes="100vw"
                  className="ab-fence ab-fence--front ab-fence--whole"
                  data-crop={FENCE_CROP_WHOLE}
                />
                <Image
                  src="/images/about/fence-drone.webp"
                  alt={t('home.photo1b')}
                  width={840}
                  height={510}
                  sizes="(max-width: 700px) 64vw, 20vw"
                  className="ab-fence ab-fence--top"
                />
                <div className="ab-screen">
                  <Image
                    src="/images/about/energy-dashboard.webp"
                    alt={t('home.photo2')}
                    width={1600}
                    height={1200}
                    // it leaves the capsule as a small crop, magnified: a sharper source keeps it crisp
                    sizes="(max-width: 700px) 90vw, 80vw"
                    className="ab-screen__shot"
                  />
                  <ul className="ab-apps" aria-hidden="true">
                    {apps.map((app, i) => (
                      <li key={app} style={n(i)}>
                        <span>{app}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="ab-dec ab-dec--home">
          <span className="ab-dec__in">{t('home.dec')}</span>
        </p>
      </section>

      {/* the printer: the heading's pill is a slice of the print head photo; it lands in its place
          there and the whole printer opens out of it; in the same move the close-up of the head
          grows out of the head seen on the pill (print-opens.tsx) */}
      <section className="ab-path ab-prn" data-sp-stop data-sp-name={t('parts.printer')}>
        {/* held still on wider screens while the part tells itself one thing at a time (stop.tsx) */}
        <div className="ab-stop">
          <div className="ab-stage">
            <Stop len={PRINT_STOP} />
            <div className="ab-prn__text">
              <h2 className="ab-q ab-say">{rise(t.rich('printer.say', sayR))}</h2>
              <p className="ab-tx">{tx('printer.p1')}</p>
              <p className="ab-tx">{tx('printer.p2')}</p>
            </div>
            <div className="ab-prn__layers">
              <PrintOpens />
              <Image
                src="/images/about/printer-front.webp"
                alt={t('printer.photo2')}
                width={1200}
                height={1600}
                sizes="(max-width: 700px) 100vw, 40vw"
                className="ab-prn__main"
                data-crop={PRINT_CROP}
              />
              <Image
                src="/images/about/printer-head.webp"
                alt={t('printer.photo')}
                width={750}
                height={1000}
                sizes="(max-width: 700px) 50vw, 18vw"
                className="ab-prn__close"
                data-view={PRINT_HEAD}
              />
            </div>
            <p className="ab-dec ab-dec--prn">
              <span className="ab-dec__in">{t('printer.dec')}</span>
            </p>
            <PrintSentence />
          </div>
        </div>
      </section>

      {/* cars: a diagnostic readout scrolling by as the cable reads it */}
      <section className="ab-path ab-cars" data-sp-stop data-sp-name={t('parts.cars')}>
        {/* held still on wider screens while the part tells itself one thing at a time (stop.tsx) */}
        <div className="ab-stop">
          <div className="ab-stage">
            <Stop len={1} />
            <PartStory kind="cars" />
            <h2 className="ab-q ab-say">{rise(t.rich('cars.say', sayCars))}</h2>
            <div className="ab-cars__body">
              <p className="ab-tx">{tx('cars.p1')}</p>
              <figure className="ab-read" aria-label={t('cars.read_label')}>
                <div className="ab-read__win">
                  <ol className="ab-read__rows">
                    {read.map((row, i) => (
                      <li key={i} data-head={/^(Adres|Address)/.test(row) || undefined}>
                        {row}
                      </li>
                    ))}
                  </ol>
                </div>
                <figcaption>{rise(t('cars.read_label'))}</figcaption>
              </figure>
            </div>
          </div>
        </div>
        <p className="ab-dec ab-dec--cars">
          <span className="ab-dec__in">{t('cars.dec')}</span>
        </p>
      </section>

      {/* projects: my own, the same approach; the names come in as doors to their pages */}
      <section className="ab-path ab-work" data-sp-stop data-sp-name={t('parts.work')}>
        <div className="ab-stop">
          <div className="ab-stage">
            <Stop len={0.85} />
            <PartStory kind="work" />
            <h2 className="ab-q ab-say">{rise(t.rich('work.say', sayWork))}</h2>
            <ul className="ab-jobs">
              <li className="ab-job">
                <span className="ab-job__rule" aria-hidden="true" />
                <a
                  href={ASPECT_NPM}
                  className="ab-job__n ab-job__n--code"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  aspect-preview
                </a>
                <p className="ab-tx">{rise(t('work.aspect'))}</p>
                <p className="ab-job__s">{rise(t('work.aspect_s'))}</p>
              </li>
              <li className="ab-job ab-job--open">
                <span className="ab-job__rule" aria-hidden="true" />
                <p className="ab-job__n">Airchos</p>
                <p className="ab-tx">{rise(t('work.airchos'))}</p>
                <p className="ab-job__s">{rise(t('work.airchos_s'))}</p>
              </li>
            </ul>
          </div>
        </div>
        <p className="ab-dec ab-dec--work">
          <span className="ab-dec__in">{t('work.dec')}</span>
        </p>
      </section>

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
            <div className="ab-peek">
              <p className="sp-label">
                {ts(`${next.key}.title`)}
                {ts(`${next.key}.tail`)}
              </p>
              <p className="ab-peek__q">{ts(`${next.key}.peek`)}</p>
            </div>
          )
        }
      />
    </SubpageFrame>
  )
}
