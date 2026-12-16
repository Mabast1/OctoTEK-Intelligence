// Pintella role pack: finance. Numbers come from spreadsheets in the person's folders.
import type { BotTemplate } from '../bot-templates'

export const BOT_TEMPLATES_FINANCE: readonly BotTemplate[] = [
  {
    id: 'close-helper',
    category: 'finance',
    name: 'Month-end close helper',
    line: 'Keeps the month-end close checklist and what is still open.',
    firstChat:
      'Asks how your close runs today, then builds a close checklist with owners, order and due days.',
    mascot: 'M1',
    watches: 'Your close checklist and the files you hand it',
    does: 'Builds the checklist for each month and tracks what is done, late or blocked.',
    reports: 'Here, on the 1st of each month',
    connectors: [],
    schedules: [
      {
        id: 'monthly-close',
        when: 'The 1st of each month at 9 AM',
        what: 'This month’s close checklist',
        rrule: '0 9 1 * *',
        prompt:
          'Start this month’s close with the close-checklist skill: list each step in order with its owner and due day, and carry over anything still open.'
      }
    ],
    events: [],
    skills: ['close-checklist'],
    example: [
      'November close: 18 steps, due by business day 5. Bank recs are first.',
      'Still open from October: the prepaid insurance true-up.'
    ]
  },
  {
    id: 'variance-explainer',
    category: 'finance',
    name: 'Variance explainer',
    line: 'Explains budget against actual in plain words.',
    firstChat:
      'Asks for this period’s budget and actuals, then explains the biggest moves and what drove them.',
    mascot: 'E1',
    watches: 'Budget and actual spreadsheets you hand it',
    does: 'Finds the biggest variances, splits them into drivers and writes a short narrative.',
    reports: 'Here, when you hand it a period’s numbers',
    connectors: [],
    schedules: [],
    events: [],
    skills: ['variance-analysis'],
    example: [
      'Opex was $42k over budget (6%). $30k is contractors on the Dallas project.',
      'Revenue was $18k under: two invoices slipped to December, not lost.'
    ]
  },
  {
    id: 'filings-digest',
    category: 'finance',
    name: 'Filings digest',
    line: 'Summarizes filings and earnings calls in one screen.',
    firstChat:
      'Asks which company and report to read, then summarizes what changed, guidance, risks and the numbers to check.',
    mascot: 'T1',
    watches: 'Filings, earnings releases and call transcripts you name',
    does: 'Summarizes what changed since last time, guidance, new risks and numbers to check, with page references.',
    reports: 'Here, when you name a report',
    connectors: [],
    schedules: [],
    events: [],
    skills: ['filing-summary'],
    example: [
      'Q3 10-Q: revenue up 8%, guidance kept. New risk: a supplier concentration note on p. 31.',
      'Check: deferred revenue fell 12% while bookings were “strong”.'
    ]
  }
]
