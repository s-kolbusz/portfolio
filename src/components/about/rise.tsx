import { type CSSProperties, Fragment, isValidElement, type ReactNode } from 'react'

/** a running count of words, for a wave that goes through several pieces of text in reading order */
export interface Wave {
  n: number
}

/**
 * Puts every word of a text into its own mask, so it can rise out of its own line (about.css, "one
 * motion per text"). Strings are split at spaces; elements are left as they are, so a rich text's tags
 * must wrap their own chunks (b: (c) => <b>{rise(c)}</b>). With a wave, each word also gets its place
 * in it as --i.
 */
export function rise(node: ReactNode, wave?: Wave): ReactNode {
  if (typeof node === 'string') {
    return node.split(/(\s+)/).map((part, j) =>
      part === '' || /^\s+$/.test(part) ? (
        part
      ) : j === 0 && /^[,.;:!?)…»”]/.test(part) ? (
        // punctuation right after a tag or a pill stays on that word's line: a word joiner forbids
        // the break that two masks side by side would allow
        <Fragment key={j}>
          {'\u2060'}
          <span className="ab-w">
            <span style={wave ? ({ '--i': wave.n++ } as CSSProperties) : undefined}>{part}</span>
          </span>
        </Fragment>
      ) : (
        <span key={j} className="ab-w">
          <span style={wave ? ({ '--i': wave.n++ } as CSSProperties) : undefined}>{part}</span>
        </span>
      )
    )
  }
  if (Array.isArray(node)) {
    return node.map((child, j) => (
      <Fragment key={isValidElement(child) && child.key != null ? child.key : j}>
        {rise(child, wave)}
      </Fragment>
    ))
  }
  return node
}

/** something that is not a word (a pill, a note) rising in its own mask, as one piece */
export function Piece({
  children,
  i,
  pill,
}: {
  children: ReactNode
  /** its place in a wave */
  i?: number
  /** a capsule: the mask leaves room for its tilt and its shadow */
  pill?: boolean
}) {
  return (
    <span className={pill ? 'ab-w ab-w--pill' : 'ab-w'}>
      <span style={i == null ? undefined : ({ '--i': i } as CSSProperties)}>{children}</span>
    </span>
  )
}
