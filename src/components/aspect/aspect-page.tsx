import { DarkBar } from '@/components/agents/dark-bar'
import { SubpageEnd, SubpageFrame, SubpageOpen } from '@/components/subpage/subpage-frame'

import { FrameWalk } from './frame-walk'

import './aspect.css'

/** placeholder copy for the rough build; the real copy goes through Codex */
const COPY = {
  en: {
    name: 'aspect-preview',
    label: 'Open source · Payload CMS plugin',
    title: 'Where did the boats go?',
    line: 'A tourist site needed one photo to work in several layouts. The CMS showed none of them.',
    facts: [
      { key: 'Role', value: 'Author, maintainer' },
      { key: 'Released', value: '0.1.0 · July 2026', note: 'now 0.4.0' },
      { key: 'Stack', value: 'TypeScript · React 19', note: 'Payload 3' },
      { key: 'Licence', value: 'MIT · npm' },
    ],
    caption: 'boats.jpg · 1600 × 1200 · whole photo',
    alt: 'Rowing boats at a mountain lake',
    lines: ['Same photo. The boats are gone.', 'The focal point keeps them.'] as [string, string],
  },
  pl: {
    name: 'aspect-preview',
    label: 'Open source · plugin do Payload CMS',
    title: 'Gdzie się podziały łódki?',
    line: 'Strona turystyczna potrzebowała jednego zdjęcia w kilku układach. CMS nie pokazywał żadnego.',
    facts: [
      { key: 'Rola', value: 'Autor, opiekun' },
      { key: 'Wydanie', value: '0.1.0 · lipiec 2026', note: 'dziś 0.4.0' },
      { key: 'Stos', value: 'TypeScript · React 19', note: 'Payload 3' },
      { key: 'Licencja', value: 'MIT · npm' },
    ],
    caption: 'boats.jpg · 1600 × 1200 · całe zdjęcie',
    alt: 'Łódki wiosłowe nad górskim jeziorem',
    lines: ['To samo zdjęcie. Łódek nie ma.', 'Punkt ostrości je trzyma.'] as [string, string],
  },
}

export function AspectPage({ locale }: { locale: string }) {
  const c = COPY[locale === 'pl' ? 'pl' : 'en']
  return (
    <SubpageFrame name={c.name} className="apx">
      <DarkBar />
      <SubpageOpen
        label={c.label}
        title={c.title}
        line={c.line}
        facts={c.facts}
        object={
          <figure className="apx-open-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- the same file scene 1 moves */}
            <img src="/images/aspect/boats.jpg" alt={c.alt} />
            <span className="apx-cross" aria-hidden="true" />
            <figcaption>{c.caption}</figcaption>
          </figure>
        }
      />
      <FrameWalk lines={c.lines} alt={c.alt} />
      <SubpageEnd next={null} />
    </SubpageFrame>
  )
}
