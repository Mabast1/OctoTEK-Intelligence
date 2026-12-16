// Pintella role pack: IT and operations.
import type { BotTemplate } from '../bot-templates'

export const BOT_TEMPLATES_IT: readonly BotTemplate[] = [
  {
    id: 'help-desk-triage',
    category: 'it',
    name: 'Help desk triage',
    line: 'Sorts IT requests and drafts the first reply.',
    firstChat:
      'Reads the last week of your IT help channel and shows how it would have sorted each request.',
    mascot: 'Q1',
    watches: 'Your IT help channel in Slack',
    does: 'Sorts each request (access, device, software, outage), sets a priority and drafts the first reply.',
    reports: 'Here, when someone asks for help',
    connectors: ['slack', 'composio'],
    apps: ['jira', 'zendesk'],
    schedules: [],
    events: [
      {
        id: 'help-posted',
        name: 'When someone posts in your IT help channel: sort it and draft a reply',
        source: 'slack',
        event: 'message',
        prompt:
          'Someone posted in the IT help channel. If it is a request, sort it with the it-ticket-triage skill and post the type, priority and a draft reply here. Reply in Slack only if my owner said I can.'
      }
    ],
    skills: ['it-ticket-triage'],
    example: [
      'P1 outage: 3 people in #it-help can’t reach the VPN since 9:40.',
      'Access: Maya needs the Finance shared drive. Draft reply ready.'
    ]
  },
  {
    id: 'runbook-writer',
    category: 'it',
    name: 'Runbook writer',
    line: 'Turns a fix or a messy doc into a clear runbook.',
    firstChat:
      'Asks what you fixed or which doc to clean up, then writes a step-by-step runbook with checks and a way back.',
    mascot: 'B1',
    watches: 'Fixes you describe and docs you hand it',
    does: 'Writes runbooks with when to use them, exact steps, a check after each and how to undo.',
    reports: 'Here, with the runbook saved next to your files',
    connectors: [],
    schedules: [],
    events: [],
    skills: ['runbook-format'],
    example: [
      'Runbook saved: Reset a user’s MFA in Entra, 7 steps, about 5 minutes.',
      'Step 4 needs the Authentication Admin role. Added to “Before you start”.'
    ]
  },
  {
    id: 'access-reviewer',
    category: 'it',
    name: 'Access reviewer',
    line: 'Lists accounts and licenses to review every month.',
    firstChat:
      'Asks where your user list and app accounts live, then lists who should lose access and which licenses are unused.',
    mascot: 'K2',
    watches: 'Your staff list and the app accounts you connect',
    does: 'Compares accounts with current staff and lists leavers, unused licenses and extra admins. Removes nothing.',
    reports: 'Here, on the 1st of each month',
    connectors: ['google', 'composio'],
    schedules: [
      {
        id: 'monthly-access',
        when: 'The 1st of each month at 9 AM',
        what: 'Accounts and licenses to review',
        rrule: '0 9 1 * *',
        prompt:
          'Run the monthly review with the access-review skill: compare app accounts with the current staff list and list what to remove or check. Remove nothing.'
      }
    ],
    events: [],
    skills: ['access-review'],
    example: [
      '2 people who left still have active accounts: Figma and the shared Gmail inbox.',
      '6 Adobe licenses unused for 60 days, about $330 a month.'
    ]
  }
]
