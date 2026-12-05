import { DarkBar } from '@/components/agents/dark-bar'
import { SubpageEnd, SubpageFrame, SubpageOpen } from '@/components/subpage/subpage-frame'

import { FrameWalk } from './frame-walk'

import './aspect.css'

/** placeholder copy for the rough build; the real copy goes through Codex */
const COPY = {
  en: {
    name: 'aspect-preview',
    label: 'Open source · Payload CMS plugin',
    title: 'Where did the walrus go?',
    line: 'A tourist site needed one photo to work in several layouts. The CMS showed none of them.',
    facts: [
      { key: 'Role', value: 'Author, maintainer' },
      { key: 'Released', value: '0.1.0 · July 2026', note: 'now 0.4.0' },
      { key: 'Stack', value: 'TypeScript · React 19', note: 'Payload 3' },
      { key: 'Licence', value: 'MIT · npm' },
    ],
    caption: 'walruses.jpg · 1600 × 1142 · whole photo',
    alt: 'Walruses lying on a beach',
    lines: ['One photo, three layouts.', 'The walrus is gone.', 'The focal point keeps it.'] as [
      string,
      string,
      string,
    ],
  },
  pl: {
    name: 'aspect-preview',
    label: 'Open source · plugin do Payload CMS',
    title: 'Gdzie się podział mors?',
    line: 'Strona turystyczna potrzebowała jednego zdjęcia w kilku układach. CMS nie pokazywał żadnego.',
    facts: [
      { key: 'Rola', value: 'Autor, opiekun' },
      { key: 'Wydanie', value: '0.1.0 · lipiec 2026', note: 'dziś 0.4.0' },
      { key: 'Stos', value: 'TypeScript · React 19', note: 'Payload 3' },
      { key: 'Licencja', value: 'MIT · npm' },
    ],
    caption: 'walruses.jpg · 1600 × 1142 · całe zdjęcie',
    alt: 'Morsy leżące na plaży',
    lines: ['Jedno zdjęcie, trzy układy.', 'Morsa nie ma.', 'Punkt ostrości go trzyma.'] as [
      string,
      string,
      string,
    ],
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
            <img src="/images/demo/walruses.jpg" alt={c.alt} />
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
