import { privacyEn } from './privacy-en'
import { privacyPl } from './privacy-pl'

/**
 * The privacy policy (2026-12-04). The text in privacy-en.ts and privacy-pl.ts was written by a
 * separate model from one list of checked facts (side-session notes, kolbusz-privacy-facts.md): each
 * language from scratch, not translated. Every claim there has to stay true of the code: the Rybbit
 * daily salt and its tracking settings (analytics.limneidos.com), what the inline tracker and the
 * error and speed senders send (components/analytics), the one cookie next-intl sets. Change the code,
 * change the policy in the same commit.
 */
export interface PrivacySection {
  /** fixed across languages: the anchor and the bar's tick */
  id:
    'who' | 'contact' | 'processors' | 'statistics' | 'errors' | 'retention' | 'storage' | 'rights'
  /** what the bar shows next to its scale while this part is read */
  name: string
  heading: string
  paragraphs: string[]
  list?: { name: string; text: string }[]
}

export interface Privacy {
  meta_title: string
  meta_description: string
  label: string
  title: string
  line: string
  updated: string
  sections: PrivacySection[]
}

export function getPrivacy(locale: string): Privacy {
  return locale === 'pl' ? privacyPl : privacyEn
}
