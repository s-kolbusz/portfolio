import type { ComponentProps, CSSProperties, ReactNode } from 'react'
import { Fragment } from 'react'

import { getTranslations } from 'next-intl/server'

import { ScrollBrake } from '@/components/subpage/scroll-brake'
import { SubpageEnd, SubpageFrame } from '@/components/subpage/subpage-frame'
import { Words } from '@/components/subpage/words'
import { nextSubpage } from '@/data/subpages'

import { DarkBar } from './dark-bar'
import { FileToDoc } from './file-to-doc'
import { FilesTitle } from './files-title'
import { LinearToBoard } from './linear-to-board'
import { MeLift } from './me-lift'
import { NoteToBrief } from './note-to-brief'
import { OkToPath } from './ok-to-path'
import { OpenToRun } from './open-to-run'
import { Progress } from './progress'
import { type SessionTask, SessionsLog } from './sessions-log'

import './agents.css'

const k = (i: number) => ({ '--k': i }) as CSSProperties
/** the end of rule 6's first line, letter by letter, so a caret can type it (linear-to-board.tsx) */
const tail = (chunks: ReactNode) => (
  <span className="ag-tail">
    {/* the tagged end is plain text in both languages; anything else in it is left out */}
    {Array.from(
      [chunks]
        .flat()
        .filter((c) => typeof c === 'string')
        .join('')
    ).map((c, i) => (
      <span key={i} className="ag-tail__l">
        {c}
      </span>
    ))}
  </span>
)
/** a text block's delay after its heading, in seconds: blocks come in in the order they are read */
const w = (s: number) => ({ '--d': `${s}s` }) as CSSProperties
/** a heading's words one by one, so a script can move its lines (files-title.tsx) */
const split = (text: string) =>
  text.split(' ').map((word, i, all) => (
    <Fragment key={i}>
      <span className="ag-r3__w">{word}</span>
      {i < all.length - 1 && ' '}
    </Fragment>
  ))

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

  const prompt = t.raw('prompt') as PromptText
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
          prompt={prompt}
          facts={(['code', 'research', 'cover', 'first'] as const).map((key) => ({
            key: t(`facts.${key}`),
            value: t(`facts.${key}_v`),
            note: t(`facts.${key}_n`),
          }))}
        />

        {/* 1: my look lifts the paper to the eye (agents.css .ag-me) */}
        <MeLift />
        {/* first screen -> 1: my line stays as the command and settles on the list it runs */}
        <OpenToRun me={prompt.me} check={prompt.check} />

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
          <Progress pin pinWhen="(min-height: 620px)" className="ag-r1__track">
            <div className="ag-r1__pin">
              {/* my "checking" from the first screen is the command; the checks are its run */}
              <p className="ag-rows__cmd" aria-hidden="true">
                <em>{prompt.me}</em>
                {prompt.check}
                <b className="ag-rows__cmd-cur" />
              </p>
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
              <p className="ag-wait" aria-hidden="true">
                <i />
              </p>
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

      {/* 1 -> 2: "done" stays, shrinks and lands as the last line of the path */}
      <OkToPath ok={t('r1.ok')} />

      {/* 2 and 3 share a box: rule 2 is held in it while rule 3's desk covers it (files-title.tsx) */}
      <div className="ag-r23">
        {/* 2: the path at poster size; the step being read is the dark one */}
        <section className="ag-plate ag-r2" data-sp-stop data-sp-name={t('parts.path')}>
          <Progress className="ag-path" at={0.6}>
            {/* the path stands on the screen while it is written (ok-to-path.tsx): the track is
              the scroll it takes, the stage holds the list in place */}
            <div className="ag-path__track">
              <div className="ag-path__stage">
                <ol>
                  {words.map((word, i) => (
                    <li key={word} style={k(i)} data-last={i === words.length - 1 || undefined}>
                      <span className="ag-path__w">
                        {/* letters, so the caret can type the word (ok-to-path.tsx) */}
                        {Array.from(word).map((c, j) => (
                          <span key={j} className="ag-path__l">
                            {c}
                          </span>
                        ))}
                      </span>
                      {notes[i] && <span className="ag-path__n">{notes[i]}</span>}
                    </li>
                  ))}
                  {/* rule 1's "done", handed over (ok-to-path.tsx): the step the path ends in */}
                  <li style={k(words.length)} data-ok>
                    {/* letters one by one: the agent's "done" is erased and the path types it again */}
                    <span className="ag-path__w" role="img" aria-label={t('r1.ok')}>
                      {Array.from(t('r1.ok')).map((c, i) => (
                        <span key={i} className="ag-ok__l" aria-hidden="true">
                          {c}
                        </span>
                      ))}
                      <b className="ag-ok__cur" aria-hidden="true" />
                    </span>
                  </li>
                </ol>
              </div>
            </div>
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

        {/* 2 -> 3: the title comes line by line over rule 2, then the conversation leaves it */}
        <FilesTitle />

        {/* 3: the conversation leaves the title, the note comes in and writes itself */}
        <Progress className="ag-plate ag-r3" at={0.7} data-sp-stop data-sp-name={t('parts.files')}>
          <h2 className="ag-r3__say">
            <span>{split(t('r3.say1'))}</span>{' '}
            <span className="ag-r3__gone">{split(t('r3.say2'))}</span>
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
      </div>

      {/* 3 -> 4: the note is rewritten into the brief the main session sends out first */}
      <NoteToBrief
        note={t('r3.note')}
        sub={t('r3.note_s')}
        items={(['set', 'out', 'watch'] as const).map((key) => ({
          head: t(`r3.${key}`),
          body: t(`r3.${key}_v`),
        }))}
        brief={t('r4.brief')}
        lines={t('r4.brief_l').split('|')}
      />

      {/* 4: two conversations with an agent; pinned, the scroll is the clock of the story */}
      <section className="ag-plate ag-r4" data-sp-stop data-sp-name={t('parts.sessions')}>
        <div className="ag-r4__track">
          <SessionsLog
            say={t('r4.say').split('|')}
            notes={[t('r4.p1'), t('r4.p2'), t('r4.p3')]}
            brief={t('r4.brief')}
            briefLines={t('r4.brief_l').split('|')}
            tasks={t.raw('r4.tasks') as SessionTask[]}
            file={t('r4.file')}
            t={t.raw('r4.chat') as ComponentProps<typeof SessionsLog>['t']}
          />
        </div>
      </section>

      {/* 4 -> 5: the stage's summary goes over to the Linear half and becomes its document */}
      <FileToDoc file={t('r4.file')} title={t('r5.linear_h')} />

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
          {/* Linear's half; its document stays on the screen beside the measurement below, until its
            first line goes over to rule 6 (linear-to-board.tsx) */}
          <div className="ag-split__linear">
            <div className="ag-split__room">
              <div className="ag-split__doc">
                {/* the ink above the held document on touch screens (linear-to-board.tsx) */}
                <i className="ag-split__cap" aria-hidden="true" />
                <h3>Linear</h3>
                <h4 className="ag-slip ag-r5__file">{t('r5.linear_h')}</h4>
                {linear.map((line, i) => (
                  <p key={line} className="ag-line" style={k(1 + i)}>
                    {line}
                  </p>
                ))}
                <p className="ag-split__c">{t('r5.linear_c')}</p>
              </div>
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
        </div>
      </Progress>

      {/* 5 -> 6: Linear's document gives its first line to rule 6 and leaves */}
      <LinearToBoard>
        {t.rich('r6.p1', { ...rich, t: () => <span className="ag-carry__dot">.</span> })}
      </LinearToBoard>

      {/* 6: the board, then what stays with me */}
      <section className="ag-r6" data-sp-stop data-sp-name={t('parts.mine')} data-dark>
        <div className="ag-r6__track">
          <div className="ag-r6__top">
            <div>
              {/* the line that came down from the strategy; its end is typed once it lands */}
              <p className="ag-tx ag-r6__p1">{t.rich('r6.p1', { ...rich, t: tail })}</p>
              <p className="ag-tx" data-rv="write" style={w(0.15)}>
                {t('r6.p2')}
              </p>
              <p className="ag-tx" data-rv="write" style={w(0.3)}>
                {t('r6.p3')}
              </p>
            </div>
            {/* the board's --p is written by linear-to-board.tsx: it is laid once the line is typed */}
            <div className="ag-board">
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
            </div>
          </div>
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
