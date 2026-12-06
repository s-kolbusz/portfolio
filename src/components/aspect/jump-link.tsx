'use client'

import type { ReactNode } from 'react'

/**
 * A link down the page that still lands on its section when the page above changes height on the
 * way (the live demo mounts its editor as the jump passes it): it follows the section for a moment.
 */
export function JumpLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a
      href={`#${to}`}
      onClick={(event) => {
        const target = document.getElementById(to)
        if (!target) return
        event.preventDefault()
        history.replaceState(null, '', `#${to}`)
        const go = () => window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY)
        go()
        const watch = new ResizeObserver(go)
        watch.observe(document.body)
        window.setTimeout(() => watch.disconnect(), 1500)
      }}
    >
      {children}
    </a>
  )
}
