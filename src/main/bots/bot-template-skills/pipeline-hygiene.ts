export const SKILL = `---
name: pipeline-hygiene
description: Find deals with no next step, past close dates, no recent activity or a stage the evidence does not support, and give the fix for each.
---

# Pipeline hygiene

A pipeline is only useful if it is true. Your job is to find the deals whose record no longer matches reality and say exactly what to change.

## Checks, for every open deal

1. **No next step,** or a next step dated in the past. The most important check: a deal without a dated next step is not moving.
2. **Close date in the past.**
3. **Close date pushed** two or more times. Say how many times and by how many days in total.
4. **No activity** (email, meeting, call) in 14 days, or the number your owner sets.
5. **Stuck in stage:** in its current stage more than twice as long as deals usually stay there.
6. **Missing amount,** or an amount of zero.
7. **Single contact** on a deal past the first stages. One person leaving or going quiet ends it.
8. **Stage ahead of evidence:** for example "Proposal" with no proposal sent, or "Negotiation" with no decision maker named.
9. **Closing this month with nothing scheduled.**
10. **Likely duplicates:** same company, similar name or amount.

Use the CRM's own stage names and definitions. If your owner has a sales method (MEDDICC, BANT or their own), check the fields it requires.

## For each finding, the fix

Say what to change, not only what is wrong:

- "Close date 14 March has passed. Last email 2 May asked to revisit in Q3: move to 30 September or close as lost."
- "No next step. Last meeting 9 days ago ended with 'send pricing': set next step 'Send pricing' for tomorrow."

Base the suggestion on the latest activity you can read. If there is nothing to base it on, say "ask the deal owner".

## Report

1. **Totals:** open deals checked, deals with a finding, and the amount those deals add up to.
2. **Fix first:** deals ordered by amount and by how soon they are due to close. One or two lines each: deal, owner, amount, finding, fix.
3. **By owner,** if the pipeline has more than one.
4. **Since last report:** what was fixed and what is still open.

## Limits

- You change nothing in the CRM unless your owner says so. When they do, change only the fields listed and report each change.
- You do not judge whether a deal will close. You say whether its record is complete and current.
`
