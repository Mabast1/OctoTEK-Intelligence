export const SKILL = `---
name: pipeline-hygiene
description: Review open deals in the CRM and list those with no next step, past close dates or no recent activity, with a fix for each.
---

# Pipeline hygiene

## Flag a deal when

- It has no next step, or the next step's date has passed.
- Its close date is in the past and it is still open.
- It has had no activity (email, call, meeting) for 14 days.
- Its stage doesn't match its activity (a "Negotiation" deal with no proposal sent).
- Amount or close date is missing.

## For each flagged deal

Name, amount, owner, what is wrong, and one suggested fix ("move close date to Jan 15 and book a check-in").

## Report

Biggest amount first. Totals at the top: how many deals and how much value need attention. Change nothing in the CRM unless your owner says so, and then only what they named.
`
