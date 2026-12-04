import type { Locale } from '@/i18n/routing'

/** the PDFs of the CV, synced from ~/Projects/.context/cv by sync_portfolio.py together with the page */
export const CV_PDF: Record<Locale, string> = {
  en: '/cv/Sebastian_Kolbusz_CV.pdf',
  pl: '/cv/Sebastian_Kolbusz_CV_PL.pdf',
}
