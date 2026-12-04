---
title: "The privacy policy does not describe how to switch statistics off, and gives no fixed retention for statistics and reports"
author: Sebastian
date: 2026-12-04
branch: feat/telemetry-check
cost: { minutes: 2, tokens: 8689 }
id: l-c06815f3
scope: repo
status: active
replaces: l-1801ed44
src: agent
touches:
  - src/data/privacy-en.ts
  - src/data/privacy.test.ts
---

## Decided
On 2026-12-04 the owner said the privacy policy must not tell visitors about the statistics opt-out switch: what the site collects is needed for it to work, and an ordinary visitor does not need to know about the switch. The switch itself stays in the code for the owner's own devices. The general GDPR right to object stays in the "Your rights" part.

The same day the owner chose to drop fixed retention periods for statistics and error/speed reports. The policy says instead that the IP address is used only at the moment a visit is recorded and not stored, and that afterwards statistics and reports cannot be linked to a person. GDPR asks for a retention period only for personal data. E-mails and calls keep their 12 months, invoices the statutory period.

## Watch out
This rests on the data really being unlinkable: no IP to Rustrak, Rybbit's daily salt switched on, no persistent visitor id in the browser. If any of that changes, the policy needs a retention period again. Every claim is tied to the code and to Rybbit's dashboard settings (button clicks, copy, errors, web vitals): change one, change the policy in the same commit.

In the code: src/data/privacy-en.ts and privacy-pl.ts (written by agy from the facts list, each language from scratch); src/data/privacy.test.ts fails if "analityka" appears in either language or if the retention part names 24 or 90.
