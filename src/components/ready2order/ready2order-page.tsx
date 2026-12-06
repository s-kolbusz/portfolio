import type { CSSProperties } from 'react'

import { getTranslations } from 'next-intl/server'

import { DarkBar } from '@/components/agents/dark-bar'
import {
  type Fact,
  SubpageEnd,
  SubpageFrame,
  SubpageOpen,
} from '@/components/subpage/subpage-frame'
import { nextSubpage } from '@/data/subpages'

import {
  parseBundleSteps,
  parseCashbookRows,
  parseReceiptLines,
  parseTeamRows,
} from './ready2order-data'
import { Ready2orderMotion } from './ready2order-motion'

import './ready2order.css'

/**
 * The ready2order case study: six years on the Vienna POS product team (2019–2025).
 * Designed from the register and thermal receipt printer:
 * - Opening (ink): question + thermal receipt roll emerging from the mini POS slit on scroll;
 * - Hardware constraint (paper): monolithic bundle pushing into an aging Chrome WebView channel;
 * - Half the bundle (ink, pinned): one slab cut in four steps + one mechanical register step window;
 * - CashBook (paper): thermal Kassenbon slip swept by a blue print head into accounting entries;
 * - Six years in one team (ink): clean typographic rows from React UI into PHP APIs and SQL.
 */
export async function Ready2orderPage({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'ready2orderPage' })
  const ts = await getTranslations({ locale, namespace: 'subpages' })

  const facts: Fact[] = [
    { key: t('facts.role'), value: t('facts.role_v'), note: t('facts.role_n') },
    { key: t('facts.mode'), value: t('facts.mode_v'), note: t('facts.mode_n') },
    { key: t('facts.period'), value: t('facts.period_v'), note: t('facts.period_n') },
    { key: t('facts.result'), value: t('facts.result_v'), note: t('facts.result_n') },
  ]

  const receiptLines = parseReceiptLines(t.raw('receipt.lines'))
  const steps = parseBundleSteps(t.raw('bundle.steps'))
  const rows = parseCashbookRows(t.raw('cashbook.rows'))
  const teamRows = parseTeamRows(t.raw('team.rows'))
  const next = nextSubpage('ready2order')

  const theme = {
    '--sp-bg': 'var(--sys-ink)',
    '--sp-fg': 'var(--sys-paper)',
    '--sp-fg-2': 'rgba(251, 249, 244, 0.78)',
    '--sp-fg-3': 'rgba(251, 249, 244, 0.64)',
  } as CSSProperties

  return (
    <SubpageFrame name={t('bar_name')} className="r2op" theme={theme}>
      <DarkBar />
      <Ready2orderMotion />

      <div className="r2op-theater">
        <span
          id="constraint"
          className="r2op-stop r2op-stop--constraint"
          aria-hidden="true"
          data-sp-stop
          data-sp-name={t('parts.constraint')}
        />
        <span
          id="bundle"
          className="r2op-stop r2op-stop--bundle"
          aria-hidden="true"
          data-sp-stop
          data-sp-name={t('parts.bundle')}
        />
        <span
          id="cashbook"
          className="r2op-stop r2op-stop--cashbook"
          aria-hidden="true"
          data-sp-stop
          data-sp-name={t('parts.cashbook')}
        />
        <span
          id="team"
          className="r2op-stop r2op-stop--team"
          aria-hidden="true"
          data-sp-stop
          data-sp-name={t('parts.team')}
        />
        <span className="r2op-band r2op-band--1" data-dark aria-hidden="true" />
        <span className="r2op-band r2op-band--2" data-paper-plate aria-hidden="true" />
        <span className="r2op-band r2op-band--3" data-dark aria-hidden="true" />
        <span className="r2op-band r2op-band--4" data-paper-plate aria-hidden="true" />
        <span className="r2op-band r2op-band--5" data-dark aria-hidden="true" />

        <div className="r2op-theater__stage">
          <div className="r2op-layer r2op-s1" data-r2o-layer data-dark>
            <SubpageOpen
              label={t('label')}
              title={t('title')}
              line={t('line')}
              facts={facts}
              object={
                <div className="r2op-roll">
                  <div className="r2op-roll__slot">
                    <div className="r2op-roll__paper">
                      <p className="r2op-roll__head">{t('receipt.head')}</p>
                      <dl className="r2op-roll__list">
                        {receiptLines.map((item) => (
                          <div key={item.k} className="r2op-roll__row">
                            <dt>{item.k}</dt>
                            <dd>{item.v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                  <div className="r2op-roll__lip">
                    <span className="r2op-roll__slit" aria-hidden="true" />
                    <a
                      className="r2op-roll__logo"
                      href="https://ready2order.com"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- static brand mark, crisp at 18px */}
                      <img
                        src="/images/r2o/ready2order-logo-on-ink.webp"
                        alt="ready2order"
                        width={640}
                        height={108}
                      />
                    </a>
                    <span className="r2op-roll__led" aria-hidden="true" />
                  </div>
                </div>
              }
            />
          </div>

          <section
            className="r2op-layer r2op-s2 r2op-constraint"
            data-r2o-layer
            data-paper-plate
            data-reveal="constraint"
          >
            <div className="r2op-in">
              <h2 className="r2op-say">
                <span className="r2op-say__a">{t('constraint.heading_a')}</span>
                <span className="r2op-say__b">{t('constraint.heading_b')}</span>
              </h2>
              <div className="r2op-constraint__grid">
                <div className="r2op-constraint__copy">
                  <p className="r2op-p">{t('constraint.p1')}</p>
                  <p className="r2op-p">{t('constraint.p2')}</p>
                </div>
                <figure className="r2op-neck" data-neck>
                  <div className="r2op-neck__labels">
                    <span>{t('constraint.bundle_label')}</span>
                    <span>{t('constraint.neck_label')}</span>
                    <span>{t('constraint.screen_label')}</span>
                  </div>
                  <div className="r2op-neck__stage" aria-hidden="true">
                    <div className="r2op-neck__bundle-slot">
                      <div className="r2op-neck__bundle" />
                    </div>
                    <div className="r2op-neck__choke">
                      <span className="r2op-neck__wall r2op-neck__wall--top" />
                      <span className="r2op-neck__gap" />
                      <span className="r2op-neck__wall r2op-neck__wall--bot" />
                    </div>
                    <div className="r2op-neck__screen">
                      <span className="r2op-neck__sbar" />
                      <span className="r2op-neck__sgrid">
                        <i />
                        <i />
                      </span>
                    </div>
                  </div>
                </figure>
              </div>
            </div>
          </section>

          <section className="r2op-layer r2op-s3 r2op-bundle" data-r2o-layer data-dark>
            <div className="r2op-in r2op-bundle__inner">
              <div className="r2op-bundle__top">
                <h2 className="r2op-bundle__title">{t('bundle.heading')}</h2>
                <div className="r2op-bundle__metric">
                  <span className="r2op-bundle__num" data-bundle-counter>
                    100%
                  </span>
                  <span className="r2op-bundle__mlabel">{t('bundle.metric_label')}</span>
                </div>
              </div>

              <div className="r2op-diagram" aria-hidden="true">
                <div className="r2op-bracket">
                  <span className="r2op-bracket__line" />
                  <span className="r2op-bracket__tag">50%</span>
                </div>

                <div className="r2op-slab">
                  <div className="r2op-seg r2op-seg--app">
                    <span>{t('bundle.blocks.app')}</span>
                  </div>
                  <div className="r2op-seg r2op-seg--deps">
                    <span>{t('bundle.blocks.deps')}</span>
                  </div>
                  <div className="r2op-seg r2op-seg--screens">
                    <span>{t('bundle.blocks.screens')}</span>
                  </div>
                  <div className="r2op-seg r2op-seg--redux">
                    <span>{t('bundle.blocks.redux')}</span>
                    <span className="r2op-seg__strike" />
                  </div>
                  <div className="r2op-seg r2op-seg--dead">
                    <span>{t('bundle.blocks.dead')}</span>
                  </div>
                  <span className="r2op-seam" />
                  <div className="r2op-note r2op-note--apollo">
                    <span>{t('bundle.apollo_note')}</span>
                  </div>
                </div>

                <div className="r2op-park">
                  <span className="r2op-note r2op-note--screens">{t('bundle.screens_note')}</span>
                </div>
              </div>

              <div className="r2op-reel">
                <div className="r2op-ticks" aria-hidden="true">
                  {steps.map((s, i) => (
                    <span key={s.title} className="r2op-tick" data-tick={i} />
                  ))}
                </div>
                <div className="r2op-reel__win">
                  <ol className="r2op-reel__strip">
                    {steps.map((step) => (
                      <li key={step.title} className="r2op-reel__row">
                        <h3 className="r2op-reel__title">{step.title}</h3>
                        <p className="r2op-reel__text">{step.text}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </section>

          <section className="r2op-layer r2op-s4 r2op-cashbook" data-r2o-layer data-paper-plate>
            <div className="r2op-in r2op-cashbook__grid">
              <div className="r2op-cashbook__copy">
                <h2 className="r2op-say">
                  <span className="r2op-say__a">{t('cashbook.heading_a')}</span>
                  <span className="r2op-say__b">{t('cashbook.heading_b')}</span>
                </h2>
                <p className="r2op-p">{t('cashbook.p1')}</p>
                <p className="r2op-p">{t('cashbook.p2')}</p>
                <p className="r2op-p">{t('cashbook.p3')}</p>
              </div>

              <div className="r2op-slip" data-slip>
                <div className="r2op-slip__head">
                  <span>{t('cashbook.slip_head')}</span>
                  <div className="r2op-slip__cols">
                    <span>{t('cashbook.pos_col')}</span>
                    <span>{t('cashbook.book_col')}</span>
                  </div>
                </div>
                <div className="r2op-slip__body">
                  <span className="r2op-slip__headbar" aria-hidden="true" />
                  <ul className="r2op-slip__rows">
                    {rows.map((row) => (
                      <li key={row.from} className="r2op-slip__row">
                        <span className="r2op-slip__from">{row.from}</span>
                        <span className="r2op-slip__wire" aria-hidden="true" />
                        <span className="r2op-slip__to">{row.to}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <span className="r2op-tear" aria-hidden="true" />
          </section>

          <section
            className="r2op-layer r2op-s5 r2op-team"
            data-r2o-layer
            data-dark
            data-reveal="team"
          >
            <div className="r2op-in">
              <div className="r2op-team__top">
                <h2 className="r2op-say">
                  <span className="r2op-say__a">{t('team.heading_a')}</span>
                  <span className="r2op-say__b">{t('team.heading_b')}</span>
                </h2>
                <p className="r2op-p r2op-team__intro">{t('team.intro')}</p>
              </div>

              <ol className="r2op-years">
                {teamRows.map((row) => (
                  <li key={row.years} className="r2op-years__row">
                    <span className="r2op-years__rule" aria-hidden="true" />
                    <p className="r2op-years__date">{row.years}</p>
                    <div className="r2op-years__body">
                      <h3 className="r2op-years__title">{row.title}</h3>
                      <p className="r2op-p">{row.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <span className="r2op-t1-rail r2op-t1-top" aria-hidden="true" />
          <span className="r2op-t1-rail r2op-t1-bot" aria-hidden="true" />
          <span className="r2op-t3-beam" aria-hidden="true" />
        </div>
      </div>

      <div data-paper-plate>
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
              <div className="r2op-peek">
                <p className="sp-label">
                  {ts(`${next.key}.title`)}
                  {ts(`${next.key}.tail`)}
                </p>
                <p className="r2op-peek__q">{ts(`${next.key}.peek`)}</p>
              </div>
            )
          }
        />
      </div>
    </SubpageFrame>
  )
}
