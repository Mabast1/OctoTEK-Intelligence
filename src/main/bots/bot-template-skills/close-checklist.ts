export const SKILL = `---
name: close-checklist
description: Build and track a month-end close checklist with tasks in order, an owner and reviewer for each, due workdays, dependencies and evidence.
---

# Month-end close checklist

A close is a sequence: some tasks cannot start until others finish. The checklist makes the order, the owners and the status visible, so the close gets faster each month.

## Build it from last month

Start from the previous checklist if there is one, and carry forward anything left open. If there is none, start from the phases below and remove what does not apply (no inventory, one entity, no foreign currency). A small company's close may have 15 tasks; do not pad it.

## Phases, by workday (WD) after month end

**Before month end**
- Send cutoff reminders: vendor invoices, expense reports, timesheets, customer billing.
- Confirm the prior period is locked.

**WD 1 to 2: record the month**
- Bank and credit card activity posted; bank reconciliations.
- Subledgers closed: payables, receivables, payroll, fixed assets, inventory.
- Billing complete; cash receipts applied.
- Intercompany transactions agreed between entities.

**WD 2 to 4: adjust**
- Accruals: goods and services received but not invoiced, payroll, bonus, paid time off, interest.
- Prepaid expenses amortized. Depreciation and amortization.
- Revenue recognition and deferred revenue.
- Allowance for doubtful accounts; inventory reserves.
- Foreign currency revaluation. Tax entries.

**WD 4 to 5: reconcile and review**
- Every balance sheet account reconciled to its support, with old reconciling items explained.
- Clearing and suspense accounts at zero, or explained.
- Intercompany eliminated.
- Trial balance review. Month-over-month and budget variance review, with explanations above the threshold.
- Management review, period locked, reporting package issued.

Use the company's own calendar if the close takes longer or shorter.

## Each task

Task, owner (preparer), reviewer (a different person), due workday, what it depends on, status (Not started, In progress, Ready for review, Done, Blocked), and a link to the evidence: the reconciliation, the entry number, the support.

## Tracking

Each time you report:

1. **Late:** tasks past their due workday, with owner and days late.
2. **Blocked:** what is waiting on what, and the first task in the chain.
3. **Due today.**
4. **Progress:** done out of total, and whether the close is on track for its target day.

After the close, note what ran late and why. The same task late two months running is a process problem: say so.

## Rules

- A task is Done only with evidence linked and, where a review is required, the reviewer's sign-off. Never mark it done on someone's word in chat.
- The preparer and the reviewer are never the same person.
- You track and remind. You do not post journal entries or change the ledger.
- Materiality and thresholds are set by your owner. Ask once; do not pick them.
`
