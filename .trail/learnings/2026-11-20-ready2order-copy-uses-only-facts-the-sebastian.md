---
title: "ready2order copy uses only facts the owner confirmed: a POS app on any device, and a bundle half the size on first load"
author: Sebastian
date: 2026-11-20
branch: redesign/decyzje
cost: { minutes: 13, tokens: 70615 }
id: l-a14d8116
scope: repo
status: active
src: agent
touches:
  - src/i18n/messages/en.json
  - src/i18n/messages/pl.json
  - docs/design/2026-11-14-historia-strony-koncept.md
---

## Decided
On 2026-11-20 the owner confirmed which ready2order facts are true. Copy in both languages may use only these:
- a POS system (SaaS) from Vienna, where he worked on the front end 2019–2025;
- used by 10,000+ cafés, shops and salons in Austria and Germany;
- it runs on any device, from weak phones and ready2order's own hardware to computers;
- the bundle was taken apart into four parts (the app's own code, dependencies, screens not needed on first load, Redux), and only one was needed on first load;
- four changes: the Webpack config rewritten, screens split off, Redux removed because it duplicated the Apollo Client cache, and dependencies updated. Dead code was also cut from the app's own code;
- the result: the bundle is 50% smaller on first load.
Name it "POS app" in English and "aplikacja POS" in Polish. The owner's own Polish heading is "Dlaczego aplikacja POS tak długo się uruchamiała?".

## Tried and ruled out
Earlier copy said "till app", "on a shop's tablet", "JavaScript loaded at start" and "dependencies updated · smaller". The owner rejected all of these as invented: there were no tablets, and he never said the dependencies got smaller.

## Watch out
Before writing copy, check every device, number and name against the owner's material (the CV, the project data, docs/design/2026-11-14-historia-strony-koncept.md). List anything not found there and ask the owner, in both languages, before you ship it.

In the code: keys under ready2order.* and navFacts.ready2order/projects in src/i18n/messages/en.json and pl.json (commit d6034170).
