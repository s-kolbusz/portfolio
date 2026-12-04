// Written by agy (Gemini 4 Neon) from the checked facts on 2026-12-04, English from the facts, not translated.
// See privacy.ts for what must stay true. Edit facts here only together with the code they describe.
import type { Privacy } from './privacy'

export const privacyEn: Privacy = {
  meta_title: 'Privacy Policy — kolbusz.xyz',
  meta_description:
    'How kolbusz.xyz handles personal data: self-hosted statistics with no stored IP addresses, error reports, one session cookie, and your GDPR rights.',
  label: 'Privacy',
  title: 'Privacy Policy',
  line: 'What data kolbusz.xyz collects and why: no outside analytics or ad companies, and no IP addresses stored in statistics.',
  updated: 'Updated December 4, 2026',
  sections: [
    {
      id: 'who',
      name: 'Controller',
      heading: 'Data controller',
      paragraphs: [
        'I am Sebastian Kolbusz, the data controller for kolbusz.xyz. I operate as a sole trader (jednoosobowa działalność gospodarcza) based in Kościelisko, Poland (the site lists "Zakopane, Poland · remote"). My Polish tax ID (NIP) is 7361751010 and my REGON is 540163758.',
        'For anything related to your personal data, email office@kolbusz.xyz or call +48 533 542 880.',
      ],
    },
    {
      id: 'contact',
      name: 'Contact',
      heading: 'Email, calls, and invoicing',
      paragraphs: [
        'This site has no contact form and no user accounts. You can email me or call me directly. The site also links to LinkedIn, GitHub, and X; if you reach out there, those platforms process the conversation under their own terms.',
        'When you email or call me, I receive your email address or phone number, your name if you give it, and what you write. I use this only to reply and talk about potential work. The legal basis is Article 6(1)(b) GDPR (taking steps at your request before entering into a contract) and Article 6(1)(f) GDPR (my legitimate interest in replying and maintaining business contact). I keep these messages for up to 12 months after the last message, then delete them.',
        'If it turns into work, I collect your company name, address, tax ID (NIP), and email address for invoices. The legal basis is Article 6(1)(b) and Article 6(1)(c) GDPR (accounting obligations). Invoices are kept for as long as tax and accounting law requires and cannot be deleted earlier on request. Payment is by bank transfer against an invoice. I do not collect card data and do not use a payment provider.',
      ],
    },
    {
      id: 'processors',
      name: 'Processors',
      heading: 'Data processors',
      paragraphs: [
        'Four providers handle hosting, routing, infrastructure, or invoicing. Transfers to the United States (Vercel and Cloudflare) rely on the EU-US Data Privacy Framework and standard contractual clauses.',
      ],
      list: [
        {
          name: 'Vercel Inc. (USA)',
          text: 'Hosts and serves the site. Its servers see your IP address and browser in their technical logs.',
        },
        {
          name: 'Cloudflare, Inc. (USA)',
          text: 'Handles DNS for the domain, forwards email sent to office@kolbusz.xyz, and runs the relay on kolbusz.xyz that passes statistics and error reports on to my server.',
        },
        {
          name: 'OVH Sp. z o.o. (Poland, Warsaw data center)',
          text: 'Provides the server where my statistics (Rybbit) and error and speed reports (Rustrak) run. I install and run both myself; neither is bought as a service.',
        },
        {
          name: 'ifirma.pl (Poland)',
          text: 'Issues and sends invoices using your company name, address, NIP, and email address.',
        },
      ],
    },
    {
      id: 'statistics',
      name: 'Statistics',
      heading: 'Site statistics',
      paragraphs: [
        'I run Rybbit on my own server to collect site statistics. I do not use Google Analytics or any other outside analytics or advertising company.',
        "For each visit, Rybbit records the page address—including URL parameters such as a campaign tag, but not the part after #—the page you came from, your country, region, and city derived from your IP address, your device type, browser, operating system, screen size, browser language, and how fast the page loaded. It also records button clicks (with the button's label), clicks on links to other sites, text you select and copy, and errors in the page's scripts.",
        'Your IP address is used to determine location and tell people from bots, and the IP address is not stored. Visitors are distinguished by a code that changes every day, so after one day two visits can no longer be linked to the same person. Statistics are never combined with emails.',
        "To opt out, open any page with `?analityka=wylacz` at the end of the URL. That saves one flag in your browser's storage and turns statistics off permanently on that device and browser. Opening a page with `?analityka=wlacz` turns them back on.",
        'The legal basis is Article 6(1)(f) GDPR (my legitimate interest in knowing which parts of the site are read). To object, email office@kolbusz.xyz.',
      ],
    },
    {
      id: 'errors',
      name: 'Error reports',
      heading: 'Error reports and page speed',
      paragraphs: [
        'Error reports and page speed measurements run through Rustrak on my own server (the same OVH server used for statistics).',
        'An error report is sent only when a script on the page fails. It includes the error message and its location in the code, your browser, operating system, browser language, the page address, and the last 30 steps before the error: clicks (described by the type of element clicked, never its text), moves between pages, warnings and errors the page wrote to the browser console, and failed server requests (their address without URL parameters).',
        'Page speed is measured once per page view. When you leave or hide the page, one short report is sent with the page address, your browser, and how fast the page showed its main content, how quickly it reacted to clicks, and how much the layout shifted (Web Vitals: LCP, INP, CLS, FCP, and TTFB), along with the type of element involved.',
        'Neither error reports nor speed reports ever contain your IP address, cookies, or anything you type into the page. The legal basis is Article 6(1)(f) GDPR (my legitimate interest in finding and fixing faults and slow pages).',
        'The `?analityka=wylacz` opt-out does not stop error reports or page speed reports. It turns off statistics only.',
      ],
    },
    {
      id: 'retention',
      name: 'Retention',
      heading: 'How long data is kept',
      paragraphs: [
        'Site statistics are kept for up to 24 months. Error reports and page speed reports are kept for up to 90 days.',
        'Data from emails and calls is kept for up to 12 months after the last message, then deleted. Invoices are kept for as long as tax and accounting law requires and cannot be deleted earlier on request.',
      ],
    },
    {
      id: 'storage',
      name: 'Cookies',
      heading: 'Cookies and browser storage',
      paragraphs: [
        'Nothing is stored on your device for statistics, advertising, or tracking. There is no consent banner because nothing stored here requires consent.',
      ],
      list: [
        {
          name: 'NEXT_LOCALE (cookie)',
          text: 'Remembers your chosen language version of the site (pl or en). It has no expiration date, so your browser deletes it when you close it. It is needed for the site to work.',
        },
        {
          name: 'Page transition title (session storage)',
          text: "When you move between subpages, the site briefly stores the next page's title in the tab's session storage to carry the transition animation, then deletes it as soon as the page opens.",
        },
        {
          name: 'Color theme on kolbusz.xyz/legacy (browser storage)',
          text: 'On the older version of the site (kolbusz.xyz/legacy), remembers your chosen light or dark theme if you switch it.',
        },
        {
          name: 'Statistics opt-out flag (browser storage)',
          text: 'Stored only on a device where you opt out using `?analityka=wylacz`.',
        },
      ],
    },
    {
      id: 'rights',
      name: 'Your rights',
      heading: 'Your rights',
      paragraphs: [
        'Under the GDPR, you have the right to access, correct, or erase your personal data, restrict or object to its processing, and request data portability for data provided for a contract.',
        'To exercise any of these rights, email office@kolbusz.xyz or call +48 533 542 880. You also have the right to file a complaint with the Polish Data Protection Authority (UODO).',
      ],
    },
  ],
}
