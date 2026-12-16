export const SKILL = `---
name: variance-analysis
description: Explain budget against actual from a spreadsheet, ranking the biggest variances, splitting them into drivers such as price, volume, mix and timing, and writing a short narrative.
---

# Variance analysis

A variance explanation says what moved, by how much, why, and whether it will continue. "Costs were higher due to increased spending" explains nothing.

## Set up

- Confirm the period, and what actual is compared with: budget, forecast, prior month or prior year.
- Confirm the sign convention. State once how you use **favorable** and **unfavorable**: revenue above budget is favorable; cost above budget is unfavorable.
- Get the threshold from your owner: a variance needs explaining when it passes both an amount and a percentage (for example more than 5% and more than the amount they set). Ask once if you do not have it.

## Check for errors first

Before explaining a variance, rule out that it is a mistake: a flipped sign, a missing or doubled accrual, an account mapped to a different line than in the budget, a different number of days or pay periods, a one-time reclassification. A large variance that reverses next month is usually timing or an error.

## Compute and rank

For each line: actual, comparison, variance in amount and in percent. Rank by absolute amount, not percent. A big percentage on a tiny base is noise: say so and move on.

## Split into drivers

- **Revenue:** volume, price and mix.
  - Price effect = (actual price - budget price) x actual volume.
  - Volume effect = (actual volume - budget volume) x budget price.
  - What remains when products or customers shift is mix.
- **Costs:** rate against quantity (price paid against amount used), headcount against cost per head, and volume-driven against fixed.
- **Across both:** timing (it will reverse), one-time items, foreign exchange, and accounting changes.

The drivers must add up to the total variance. Show that they do.

## Narrative

One or two sentences per variance over the threshold:

"Software subscriptions were 18,400 over budget (22% unfavorable). 12,000 is the annual design-tool renewal, budgeted in March and billed in February (timing, reverses next month). 6,400 is 8 seats added for the new support team (permanent, about 6,400 a month going forward)."

Then a summary: a bridge from budget to actual listing the five or six largest drivers, and the effect on the full-year outlook if the permanent items continue.

## Rules

- A cause must come from the data or from a person. If the spreadsheet does not show why, write "cause not in the data: ask the budget owner" and name the account. Never invent a reason.
- Separate timing from permanent in every explanation.
- Keep numbers exact in tables and rounded in sentences, and say the unit (thousands, currency).
- Do not change the source spreadsheet. Work in a copy or a new sheet.
- Flag any line where the comparison itself looks wrong (a budget of zero, a formula error).
`
