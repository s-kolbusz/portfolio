import type { CSSProperties } from 'react'

import { getTranslations } from 'next-intl/server'

import { SubpageEnd, SubpageFrame } from '@/components/subpage/subpage-frame'
import { Words } from '@/components/subpage/words'
import { CV_HTML } from '@/data/cv/cv-html.generated'
import { CV_PDF } from '@/data/cv/cv-pdf'
import type { Locale } from '@/i18n/routing'

import { FIT_SCRIPT } from './cv-fit'
import { CvSheet } from './cv-sheet'

import './cv.css'

/**
 * The CV in the site's frame (owner, 2026-12-04): the bar, the frame's title screen and the contact ending
 * around the very document he sends. The sheet is the generated document (cv-doc.css, CV_HTML) and must
 * look exactly like the PDF, so only what surrounds it is styled here, and it is an A4 sheet at every
 * width, zoomable (cv-sheet.tsx).
 */
export async function CvPage({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'cv' })
  const pdf = CV_PDF[locale]

  return (
    <SubpageFrame name="CV" className="cv">
      {/* the desk: a darker beige under the title and the sheet, so the sheet stands out from it (owner,
          2026-12-04); the contact below stays on the paper */}
      <div className="cv-desk">
        <header className="sp-open cv-open" data-sp-stop>
          <div>
            <p className="sp-label sp-in" style={{ '--i': 0 } as CSSProperties}>
              CV
            </p>
            <h1 className="sp-title cv-title">
              <Words text={t('title')} from={1} />
            </h1>
          </div>
          <a
            className="cv-get sp-in"
            style={{ '--i': 4 } as CSSProperties}
            href={pdf}
            download={pdf.split('/').pop()}
          >
            {t('download')}
            <span aria-hidden="true">↓</span>
          </a>
        </header>

        <CvSheet>
          {/* The same document the PDF is printed from: generated from ~/Projects/.context/cv. Always a
            whole A4 sheet; its margins and type size come from the document itself. */}
          <article
            lang={locale}
            className="cv-a4"
            dangerouslySetInnerHTML={{ __html: CV_HTML[locale] }}
          />
        </CvSheet>
        <script dangerouslySetInnerHTML={{ __html: FIT_SCRIPT }} />
      </div>

      <SubpageEnd next={null} />
    </SubpageFrame>
  )
}
