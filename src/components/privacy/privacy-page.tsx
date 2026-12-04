import type { CSSProperties, ReactNode } from 'react'

import { SubpageEnd, SubpageFrame } from '@/components/subpage/subpage-frame'
import { Words } from '@/components/subpage/words'
import { CONTACT_EMAIL } from '@/data/contact'
import type { Privacy } from '@/data/privacy'

import './privacy.css'

const PHONE = '+48 533 542 880'
const PIECES = new RegExp(
  `(\`[^\`]+\`|${CONTACT_EMAIL.replace('.', '\\.')}|${PHONE.replace('+', '\\+')})`,
  'g'
)

/** a paragraph of the policy: `code` in backticks, the e-mail and the phone as links */
function Rich({ text }: { text: string }) {
  return text.split(PIECES).map((piece, i): ReactNode => {
    if (piece.startsWith('`') && piece.endsWith('`'))
      return <code key={i}>{piece.slice(1, -1)}</code>
    if (piece === CONTACT_EMAIL)
      return (
        <a key={i} href={`mailto:${CONTACT_EMAIL}`}>
          {piece}
        </a>
      )
    if (piece === PHONE)
      return (
        <a key={i} href={`tel:${PHONE.replaceAll(' ', '')}`}>
          {piece}
        </a>
      )
    return piece
  })
}

/**
 * The privacy policy: the subpage frame's grammar (the bar's scale, the contact ending) without its
 * object and facts, because a legal text has none. A reading page: the title, then each part as a
 * numbered heading beside its text, one tick on the bar per part.
 */
export function PrivacyPage({ privacy }: { privacy: Privacy }) {
  return (
    <SubpageFrame name={privacy.label} className="pv">
      <header className="sp-open pv-open" data-sp-stop>
        <p className="sp-label sp-in" style={{ '--i': 0 } as CSSProperties}>
          {privacy.label}
        </p>
        <h1 className="sp-title pv-title">
          <Words text={privacy.title} from={1} />
        </h1>
        <p className="sp-line sp-in" style={{ '--i': 4 } as CSSProperties}>
          {privacy.line}
        </p>
        <p className="pv-updated sp-in" style={{ '--i': 5 } as CSSProperties}>
          {privacy.updated}
        </p>
      </header>

      {privacy.sections.map((section, n) => (
        <section
          key={section.id}
          id={section.id}
          className="pv-part"
          data-sp-stop
          data-sp-name={section.name}
          data-rv="up"
        >
          <h2 className="pv-head">
            <span className="pv-num">{String(n + 1).padStart(2, '0')}</span>
            {section.heading}
          </h2>
          <div className="pv-body">
            {section.paragraphs.map((text, i) => (
              <p key={i}>
                <Rich text={text} />
              </p>
            ))}
            {section.list && (
              <dl className="pv-list">
                {section.list.map((item) => (
                  <div key={item.name}>
                    <dt>{item.name}</dt>
                    <dd>
                      <Rich text={item.text} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      ))}

      <SubpageEnd next={null} />
    </SubpageFrame>
  )
}
