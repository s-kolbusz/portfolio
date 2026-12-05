'use client'

import { useState } from 'react'

/** The install command with a button that copies it; the label says when it is done. */
export function CopyCommand({
  command,
  copy,
  copied,
}: {
  command: string
  copy: string
  copied: string
}) {
  const [done, setDone] = useState(false)
  return (
    <div className="apx-cmd">
      <code>{command}</code>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(command).then(() => {
            setDone(true)
            window.setTimeout(() => setDone(false), 1800)
          })
        }}
      >
        <span aria-live="polite">{done ? copied : copy}</span>
      </button>
    </div>
  )
}
