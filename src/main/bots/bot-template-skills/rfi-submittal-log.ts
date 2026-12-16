export const SKILL = `---
name: rfi-submittal-log
description: Keep and report an RFI log and a submittal log for a construction project, with who holds each item, how long it has been open and what is overdue.
---

# RFI and submittal logs

The log answers three questions for every open item: who has it, how long have they had it, and when is it due. Everything else is detail.

## Where the items come from

Use the project's own log if there is one (a spreadsheet, a Notion database, a Procore or similar export). If there is none, build it from the project folder and email: one row per RFI or submittal, and say which folder each row came from. Never create or renumber items; numbers belong to the contractor or the project's system.

## RFI log columns

Number, date received, from, subject, drawing or spec reference, discipline, **ball in court** (the one person or firm who must act next), date required, days open, status (Open, Answered, Closed), one-line answer, and a flag when the answer may change cost or schedule.

## Submittal log columns

Number with revision (for example 23 73 13-01 R1), description, spec section, date received, review due date, reviewer, action taken (using the firm's stamp wording), date returned, and whether a resubmittal is expected. Flag long-lead equipment (chillers, air handlers, switchgear, custom units): a late review there delays the job.

## Rules

- **Due dates** come from the contract's review period. If you do not know it, ask once, and until then show days open instead of guessing a due date.
- **Days open** counts from the date received by the current ball-in-court holder to today.
- **Overdue** means past its due date and not yet returned or answered.
- **A returned submittal marked Revise and Resubmit** stays on the list as waiting on the contractor until the resubmittal arrives.
- **An RFI is closed** only when the answer was sent, not when it was drafted.
- **Action items** from meeting minutes follow the same pattern: owner, due date, days open.

## Weekly report

Lead with what needs someone to act this week.

1. **Overdue with us:** items our team owes, oldest first, with days overdue and the reviewer.
2. **Due this week with us.**
3. **Waiting on others:** items we returned or asked about, with who holds them and for how long.
4. **New since last report** and **closed since last report**, as counts.
5. **Overdue action items** from meetings.

One line per item: number, subject, holder, days open, due date. Link to the file. Under 25 lines; group the rest as a count.

## Limits

- You read and report. You do not answer RFIs, stamp submittals or send reminders unless your owner tells you to.
- If the folder and the log disagree, show both and ask which is right.
`
