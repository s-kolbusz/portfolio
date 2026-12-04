---
title: "The redesign took the root and the old site moved to /legacy, one app with two root layouts"
author: Sebastian
date: 2026-12-04
branch: release/root-swap
cost: { minutes: 1, tokens: 2905 }
id: l-7ad3ac9a
scope: repo
status: active
src: agent
touches:
  - src/data/project-redirects.ts
  - src/proxy.ts
  - src/lib/page-metadata.ts
  - src/data/subpages.ts
  - e2e/site.spec.ts
---

## Decided
The owner moved the redesign from /v2/<locale> to /<locale> and the old site to /legacy/<locale> on 2026-12-04 (he chose /legacy over /v1). Still one Next app, one Vercel deployment, two root layouts; no rewrites to another deployment ("porządnie, nie łatanina").
The new site is indexed (canonical + hreflang on /<locale>/…); /legacy is noindex, follow, with canonicals on its own /legacy addresses. The sitemap lists only the new home and its built subpages.
Old addresses of pages only the old site has (/<locale>/cv, /projects, /projects/:slug, /services, /design) 301 to /legacy/<locale>/…; /v2/:path* 301 to /:path*; bare /legacy 301 to /legacy/en. Client-work case studies 301 straight to stronypodhale.pl first, from /legacy too.
ready2order stays on the home page and in the menu only; the door at the end of /agents to an unbuilt ready2order subpage was removed (owner: "ready2order powinno zostać tylko i wyłącznie na głównej").

## Watch out
- next-intl's createNavigation knows only /<locale>; both sites use our own Link/usePathname/useRouter from createPrefixedNavigation. Old-site components must import navigation-legacy, or their "home" link lands on the new site.
- The proxy skips /legacy, otherwise next-intl reads "legacy" as a missing locale and redirects to /en/legacy/….
- Redirects in next.config run before the proxy, so /en/cv never reaches next-intl.
- The home contact visual baseline keeps the file name v2-home-contact-en.png, so no new snapshot was needed.

In the code: src/i18n/{hrefs.ts,site-pages.ts,prefixed-navigation.tsx,navigation.tsx,navigation-legacy.tsx}, src/data/project-redirects.ts (legacyRedirects), src/proxy.ts, src/lib/page-metadata.ts (legacy flag), src/app/[locale], src/app/legacy/[locale], src/data/subpages.ts, e2e/site.spec.ts.
