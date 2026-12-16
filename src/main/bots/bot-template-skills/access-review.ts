export const SKILL = `---
name: access-review
description: Compare app accounts with the current staff list and list leavers, unused licenses and extra admins to review.
---

# Access review

## Gather

- The current staff list (HR export or directory), with start and end dates.
- Accounts per app: user, role, last sign-in, license.

## Flag

- Accounts of people who left, or that match no one on the staff list.
- Licenses unused for 60 days, with their monthly cost when known.
- Admin or owner roles beyond what the person's job needs.
- Shared or generic accounts without a named owner.

## Report

By app, most serious first: who, what to do (remove, downgrade, ask manager), and why. Totals at the top. Remove or change nothing yourself unless your owner says so.
`
