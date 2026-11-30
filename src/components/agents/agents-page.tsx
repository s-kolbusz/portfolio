import type { CSSProperties, ReactNode } from 'react'

import { getTranslations } from 'next-intl/server'

import { ScrollBrake } from '@/components/subpage/scroll-brake'
import { SubpageEnd, SubpageFrame } from '@/components/subpage/subpage-frame'
import { Words } from '@/components/subpage/words'
import { nextSubpage } from '@/data/subpages'

import { DarkBar } from './dark-bar'
import { Progress } from './progress'
import { SessionsDrop } from './sessions-drop'

import './agents.css'

const k = (i: number) => ({ '--k': i }) as CSSProperties
/** a text block's delay after its heading, in seconds: blocks come in in the order they are read */
const w = (s: number) => ({ '--d': `${s}s` }) as CSSProperties

type PromptText = { agent: string; done: string; me: string; check: string }

/**
 * The first screen, direction C (owner, 2026-11-27): built of full-width bands like the run of rule 1
 * below it. The agent speaks on ink, I speak on paper: my line is the terminal row in inverse, the
 * active one. On entry the title rises, the agent's "done" is typed and struck, then the paper band
 * slides in from the right and "checking" is typed on it. As the screen leaves, the paper slides off
 * the row to the left and leaves my line in light type on ink: the checking has started. The same
 * paper band comes back at the end of the run ("I judge look and motion myself"), so the two bands
 * bracket it. It keeps the frame's grammar (label, title, line, four facts) and its entry classes.
 */
function AgentsOpen({
  label,
  title,
  line,
  prompt,
  facts,
}: {
  label: string
  title: string
  line: string
  prompt: PromptText
  facts: { key: string; value: string; note: string }[]
}) {
  const a = prompt.done.length
  const m = prompt.check.length
  return (
    <section className="sp-open ag-open" data-sp-stop>
      {/* the prompt plays for about 2.9 s (agents.css): the wheel is heavy until "ja › sprawdzam" is typed */}
      <ScrollBrake until=".ag-band--me .ag-type" ms={2900} />
      <div className="ag-open__top">
        <p className="sp-label sp-in" style={{ '--i': 0 } as CSSProperties}>
          {label}
        </p>
        <h1 className="sp-title ag-open__title">
          <Words text={title} from={1} />
        </h1>
        <p className="sp-line sp-in ag-open__line" style={{ '--i': 5 } as CSSProperties}>
          {line}
        </p>
      </div>
      <div className="ag-bands" aria-hidden="true">
        <p className="ag-band ag-band--agent">
          <em>{prompt.agent}</em>
          <span className="ag-type" style={{ '--n': a, '--at': '0.75s' } as CSSProperties}>
            <s>{prompt.done}</s>
          </span>
        </p>
        <p className="ag-band ag-band--me">
          <em>{prompt.me}</em>
          <span className="ag-type" style={{ '--n': m, '--at': '2.35s' } as CSSProperties}>
            {prompt.check}
          </span>
          <i className="ag-cursor" />
        </p>
      </div>
      <dl className="sp-facts ag-open__facts">
        {facts.map((fact, i) => (
          <div key={fact.key} className="sp-in" style={{ '--i': 30 + i } as CSSProperties}>
            <dt>{fact.key}</dt>
            <dd>
              {fact.value}
              <small>{fact.note}</small>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * "How I work with agents" (owner approved Fable's middle C2 and its motion, 2026-11-27): one plate per
 * rule, the material larger than the text, ink and paper alternating as on the home page. Each rule
 * moves the way its own material works, as a function of the scroll (progress.tsx writes --p, the CSS
 * does the rest): the checks run one by one and only then does "done" fill in; the path darkens the
 * step being read; the conversation fades while the note writes itself; the only liquid on the page
 * splits off and comes back (sessions-drop.tsx); one half of the screen stays empty while the other
 * fills; the tasks are laid on the board and the stamps land. All copy is a stand-in from the approved
 * facts until Codex writes it.
 */
export async function AgentsPage({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'agentsPage' })
  const ts = await getTranslations({ locale, namespace: 'subpages' })
  const next = nextSubpage('agents')

  const rich = { b: (chunks: ReactNode) => <b>{chunks}</b> }
  const grey = { g: (chunks: ReactNode) => <span className="ag-g">{chunks}</span> }
  const checks = t('r1.checks').split('|')
  const words = t('r2.words').split('|')
  const notes: Record<number, ReactNode> = {
    0: t('r2.n0'),
    3: t('r2.n3'),
    4: t.rich('r2.n4', rich),
  }
  const linear = t('r5.linear_l').split('|')
  const finalA = t('r6.final_a')
  const finalB = t('r6.final_b')
  const finalC = t('r6.final_c')
  const nA = finalA.split(' ').length
  const nB = finalB.split(' ').length

  const ink = {
    '--sp-bg': 'var(--sys-ink)',
    '--sp-fg': 'var(--sys-paper)',
    '--sp-fg-2': 'rgba(251, 249, 244, 0.72)',
    '--sp-fg-3': 'rgba(251, 249, 244, 0.4)',
  } as CSSProperties

  return (
    <SubpageFrame name={t('name')} theme={ink} className="ag">
      <DarkBar />
      <div data-dark>
        <AgentsOpen
          label={t('label')}
          title={t('title')}
          line={t('line')}
          prompt={t.raw('prompt') as PromptText}
          facts={(['code', 'research', 'cover', 'first'] as const).map((key) => ({
            key: t(`facts.${key}`),
            value: t(`facts.${key}_v`),
            note: t(`facts.${key}_n`),
          }))}
        />

        {/* 1: the same terminal runs on. Seven checks, my look, and only then "done" */}
        <section className="ag-r1" data-sp-stop data-sp-name={t('parts.run')}>
          <div className="ag-r1__body">
            <h2 className="ag-say" data-rv="rise">
              {t.rich('r1.say', grey)}
            </h2>
            <div>
              <p className="ag-tx" data-rv="write" style={w(0.35)}>
                {t.rich('r1.p1', rich)}
              </p>
              <p className="ag-tx" data-rv="write" style={w(0.5)}>
                {t.rich('r1.p2', rich)}
              </p>
            </div>
            <p className="ag-tx" data-rv="write" style={w(0.65)}>
              {t.rich('r1.p3', rich)}
            </p>
          </div>
          <Progress pin className="ag-r1__track">
            <div className="ag-r1__pin">
              <ol className="ag-rows">
                {checks.map((check, i) => (
                  <li key={check} style={k(i)}>
                    <span>
                      {check}
                      <b className="ag-rows__cur" aria-hidden="true" />
                    </span>
                    <i>{t('r1.passed')}</i>
                  </li>
                ))}
              </ol>
              <div className="ag-me">
                <p>{t('r1.me')}</p>
                <i>{t('r1.me_tag')}</i>
              </div>
              <div className="ag-ok">
                <p>{t('r1.ok')}</p>
                <i>{t('r1.ok_n')}</i>
              </div>
            </div>
          </Progress>
        </section>
      </div>

      {/* 2: the path at poster size; the step being read is the dark one */}
      <section className="ag-plate ag-r2" data-sp-stop data-sp-name={t('parts.path')}>
        <Progress className="ag-path" at={0.6}>
          <ol>
            {words.map((word, i) => (
              <li key={word} style={k(i)} data-last={i === words.length - 1 || undefined}>
                <span className="ag-path__w">{word}</span>
                {notes[i] && <span className="ag-path__n">{notes[i]}</span>}
              </li>
            ))}
          </ol>
        </Progress>
        <div className="ag-r2__body">
          <div>
            <h2 className="ag-say" data-rv="rise">
              {t('r2.say')}
            </h2>
            <p className="ag-skip" data-rv="write" style={w(0.3)}>
              {t('r2.skip')}
            </p>
          </div>
          <p className="ag-tx" data-rv="write" style={w(0.45)}>
            {t('r2.p1')}
          </p>
          <p className="ag-tx" data-rv="write" style={w(0.6)}>
            {t.rich('r2.p2', rich)}
          </p>
        </div>
      </section>

      {/* 3: the conversation fades, the note writes itself */}
      <Progress className="ag-plate ag-r3" at={0.7} data-sp-stop data-sp-name={t('parts.files')}>
        <h2 className="ag-r3__say">
          <span>{t('r3.say1')}</span> <span className="ag-r3__gone">{t('r3.say2')}</span>
        </h2>
        <div className="ag-r3__grid">
          <div className="ag-r3__body">
            <p className="ag-tx" data-rv="write" style={w(0.55)}>
              {t.rich('r3.p1', rich)}
            </p>
            <p className="ag-tx" data-rv="write" style={w(0.7)}>
              {t.rich('r3.p2', rich)}
            </p>
          </div>
          <div className="ag-note-hold">
            <div className="ag-note" data-rv="drop">
              <div className="ag-note__in" style={k(0)}>
                <h3>{t('r3.note')}</h3>
                <p>{t('r3.note_s')}</p>
              </div>
              <dl>
                {(['set', 'out', 'watch'] as const).map((key, i) => (
                  <div key={key}>
                    <dt className="ag-note__in" style={k(1 + i * 2)}>
                      {t(`r3.${key}`)}
                    </dt>
                    <dd className="ag-note__in" style={k(2 + i * 2)}>
                      {t(`r3.${key}_v`)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </Progress>

      {/* 4: the only liquid on the page */}
      <section className="ag-plate ag-r4" data-sp-stop data-sp-name={t('parts.sessions')}>
        <SessionsDrop
          say={t('r4.say').split('|')}
          main={t('r4.main')}
          caps={t('r4.caps').split('|')}
          out={t('r4.out')}
          file={t('r4.file')}
          brief={t('r4.brief')}
          briefLines={t('r4.brief_l').split('|')}
        />
        <div className="ag-r4__body">
          <p className="ag-tx" data-rv="write">
            {t('r4.p1')}
          </p>
          <p className="ag-tx" data-rv="write" style={w(0.15)}>
            {t('r4.p2')}
          </p>
          <p className="ag-tx" data-rv="write" style={w(0.3)}>
            {t('r4.p3')}
          </p>
        </div>
      </section>

      {/* 5: the screen cut in half. the tool without read access stays empty, Linear fills in */}
      <Progress className="ag-plate ag-r5" at={0.7} data-sp-stop data-sp-name={t('parts.tools')}>
        <h2 className="ag-say ag-r5__say" data-rv="rise">
          {t.rich('r5.say', grey)}
        </h2>
        <div className="ag-split">
          <div className="ag-split__plane">
            <h3>{t('r5.plane')}</h3>
            <h4 className="ag-try" style={k(0)}>
              {t('r5.linear_h')}
            </h4>
            <div className="ag-void" aria-hidden="true">
              <p className="ag-try" style={k(1)}>
                <em>agent ›</em> {t('r5.plane_ask')}
              </p>
              <p className="ag-try ag-void__got" style={k(2)}>
                <em>←</em> {t('r5.plane_got')}
              </p>
              <p className="ag-try" style={k(3)}>
                <em>agent ›</em> <i />
              </p>
            </div>
            <p className="ag-split__c">{t('r5.plane_c')}</p>
          </div>
          <div className="ag-split__linear">
            <h3>Linear</h3>
            <h4 className="ag-line" style={k(0)}>
              {t('r5.linear_h')}
            </h4>
            {linear.map((line, i) => (
              <p key={line} className="ag-line" style={k(1 + i)}>
                {line}
              </p>
            ))}
            <p className="ag-split__c">{t('r5.linear_c')}</p>
          </div>
        </div>
        <div className="ag-r5__foot">
          <p className="ag-three" role="img" aria-label={t('r5.three')}>
            <span aria-hidden="true">
              1 <b style={k(0)} />
            </span>
            <span aria-hidden="true">
              2 <b style={k(1)} />
            </span>
            <span aria-hidden="true">
              3 <u>trail</u>
            </span>
          </p>
          <div>
            <p className="ag-tx" data-rv="write">
              {t('r5.p1')}
            </p>
            <p className="ag-tx" data-rv="write" style={w(0.15)}>
              {t.rich('r5.p2', rich)}
            </p>
          </div>
        </div>
      </Progress>

      {/* 6: the board, then what stays with me */}
      <section className="ag-r6" data-sp-stop data-sp-name={t('parts.mine')} data-dark>
        <div className="ag-r6__top">
          <div>
            <p className="ag-tx" data-rv="write">
              {t.rich('r6.p1', rich)}
            </p>
            <p className="ag-tx" data-rv="write" style={w(0.15)}>
              {t('r6.p2')}
            </p>
            <p className="ag-tx" data-rv="write" style={w(0.3)}>
              {t('r6.p3')}
            </p>
          </div>
          <Progress className="ag-board" at={0.8} doneAt={0.8}>
            <div>
              <h3>{t('r6.work')}</h3>
              <div className="ag-task" style={k(0)}>
                {t('r6.t1')}
                <small>{t('r6.t1_n')}</small>
              </div>
              <div className="ag-task" style={k(1)}>
                {t('r6.t2')}
                <span className="ag-tag">{t('r6.t2_tag')}</span>
              </div>
              <div className="ag-task" style={k(2)}>
                {t('r6.t3')}
                <span className="ag-tag ag-tag--k">{t('r6.t3_tag')}</span>
                <small>{t('r6.t3_n')}</small>
              </div>
            </div>
            <div className="ag-board__ideas">
              <h3>{t('r6.ideas')}</h3>
              <div className="ag-task ag-task--idea" style={k(3)}>
                {t('r6.i1')}
                <small>{t('r6.i1_n')}</small>
              </div>
              <div className="ag-task ag-task--out" style={k(4)}>
                <s>{t('r6.i2')}</s>
                <small>{t('r6.i2_n')}</small>
              </div>
            </div>
          </Progress>
        </div>
        <p className="ag-final" data-rv>
          <Words text={finalA} />{' '}
          <span className="ag-final__g">
            <Words text={finalB} from={nA} />
          </span>{' '}
          <span className="ag-final__me" style={{ '--n': nA + nB } as CSSProperties}>
            <Words text={finalC} from={nA + nB} />
          </span>
        </p>
        <p className="ag-onward" data-rv="write">
          {t.rich('r6.onward', rich)}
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
            <div className="ag-peek">
              <p className="sp-label">
                {ts(`${next.key}.title`)}
                {ts(`${next.key}.tail`)}
              </p>
              <p className="ag-peek__q">{ts(`${next.key}.peek`)}</p>
            </div>
          )
        }
      />
    </SubpageFrame>
  )
}
