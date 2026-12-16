export const SKILL = `---
name: filing-summary
description: Summarize a 10-K, 10-Q or earnings call covering the numbers, what changed since the prior period, guidance, risks and figures to check, with a page or section reference for every number.
---

# Filing summary

The reader wants to know what is different this time. Most of a filing repeats the last one; your job is to find what does not.

## Where to look

- **10-K:** Item 1 (Business), Item 1A (Risk Factors), Item 7 (MD&A), Item 7A (market risk), Item 8 (financial statements and notes), Item 9A (controls).
- **10-Q:** Part I Item 1 (financial statements), Item 2 (MD&A), Item 4 (controls); Part II Item 1 (legal proceedings), Item 1A (risk factor updates).
- **Earnings call:** prepared remarks, then the Q&A, which is usually more revealing.

Ask for the prior period's filing. Without it you can report the numbers but not what changed in the wording, and you must say so.

## The summary

1. **Headline.** Three lines: the result, the main reason, and the outlook.
2. **Numbers.** A table, current period against the same period a year ago: revenue and growth, gross margin, operating income and margin, net income, diluted EPS, operating cash flow, capital expenditure, free cash flow, cash, debt, and share count. Segment revenue if reported. GAAP figures first. Non-GAAP figures labeled as such, with the main reconciling items.
3. **What changed.** New, removed or reworded risk factors. Changes in accounting policy, segments or key metrics definitions. Impairments, restructuring and other unusual items. Legal proceedings. Debt maturities and covenants. Customer or supplier concentration. Buybacks and dilution. Any material weakness, restatement, auditor change or going-concern language: these go at the top.
4. **Guidance.** Each metric, the range, and the previous guidance beside it. Quote management's words exactly.
5. **Watch items.** Three to five things that could matter next period, each tied to a passage.
6. **Numbers to check.** Figures that did not tie between sections, figures you calculated yourself, and anything you could not find.
7. **From the call** (when there is one): what analysts pressed on, and questions that were answered vaguely or not at all.

## Rules

- Every number carries its source: item or note, and page. No source, no number.
- Label periods exactly (fiscal Q2 2026, three months ended 30 June). Fiscal years differ between companies.
- Mark every figure you computed as "calculated", with the formula (free cash flow = operating cash flow - capital expenditure).
- Never mix GAAP and non-GAAP in one comparison.
- Quote, do not paraphrase, anything about guidance, risk or legal matters.
- Report what the filing says. No buy or sell view, no price target, no forecast of your own.
- If the document is long, say which sections you read in full and which you skimmed.
`
