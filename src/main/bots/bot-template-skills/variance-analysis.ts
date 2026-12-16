export const SKILL = `---
name: variance-analysis
description: Explain budget against actual, the biggest variances, their drivers and a short narrative.
---

# Variance analysis

## Steps

1. Line up budget and actual by account for the period, and year to date.
2. Compute the variance in money and percent. Mark favorable and unfavorable.
3. Keep the variances above a threshold (by default 5% and a material amount; use the owner's if given).
4. Split each into drivers: volume, price or rate, timing (moved to another month), one-off, or error.

## Report

- Two-line summary: total over or under, and the main reason.
- Biggest variances first, each with the amount, the driver and whether it repeats.
- Questions for the account owners where the driver is unclear.

Rules: show the numbers you used. Never call something timing without evidence that it comes back.
`
