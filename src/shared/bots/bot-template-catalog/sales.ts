// Pintella role pack: sales. Calendar and mail come from Google; the CRM connects through Apps.
import type { BotTemplate } from '../bot-templates'

export const BOT_TEMPLATES_SALES: readonly BotTemplate[] = [
  {
    id: 'account-researcher',
    category: 'sales',
    name: 'Account researcher',
    line: 'Sends a one-screen brief before every customer meeting.',
    firstChat:
      'Looks at your next customer meeting and writes its brief now, so you can see the format before it runs on its own.',
    mascot: 'G1',
    watches: 'Your calendar’s meetings with people outside your company',
    does: 'Researches the company and attendees: what they do, recent news, likely priorities and questions to ask.',
    reports: 'Here, shortly before each customer meeting',
    connectors: ['google', 'composio'],
    apps: ['hubspot', 'salesforce'],
    schedules: [],
    events: [
      {
        id: 'meeting-soon',
        name: 'When a customer meeting is about to start: send its brief',
        source: 'calendar',
        event: 'starting_soon',
        prompt:
          'A meeting is about to start. If anyone attending is outside my owner’s company, write a brief with the account-brief skill. Otherwise do nothing.'
      }
    ],
    skills: ['account-brief'],
    example: [
      'Acme Mechanical, 10 AM: 120 people, opened a Dallas office in May. Sara Lee is new as COO.',
      'Ask about: their 2027 service contract renewals and the Dallas hiring push.'
    ]
  },
  {
    id: 'follow-up-writer',
    category: 'sales',
    name: 'Follow-up writer',
    line: 'Turns call notes into a follow-up email draft.',
    firstChat:
      'Asks you to paste notes or a transcript from a recent call, then drafts the follow-up email with the next steps and dates you agreed.',
    mascot: 'T1',
    watches: 'Call notes and transcripts you hand it',
    does: 'Drafts a short follow-up email: recap, agreed next steps with owners and dates, and one clear ask. Never sends.',
    reports: 'Here, as a draft for you to send',
    connectors: ['google'],
    schedules: [],
    events: [],
    skills: ['follow-up-email'],
    example: [
      'Draft ready for Dana at Northwind: recap, pricing sheet attached, pilot start Jan 12.',
      'You promised a security doc by Friday; I added it to the next steps.'
    ]
  },
  {
    id: 'pipeline-keeper',
    category: 'sales',
    name: 'Pipeline keeper',
    line: 'Finds stale deals and missing next steps every week.',
    firstChat:
      'Reads your open deals in the CRM you connect and lists the ones that need attention, with the fix for each.',
    mascot: 'Q1',
    watches: 'Open deals in your CRM',
    does: 'Lists deals with no next step, close dates in the past and no activity for 14 days. Changes nothing unless you say so.',
    reports: 'Here, Mondays at 9 AM',
    connectors: ['composio'],
    apps: ['hubspot', 'salesforce'],
    schedules: [
      {
        id: 'weekly-pipeline',
        when: 'Mondays at 9 AM',
        what: 'Deals that need attention',
        rrule: '0 9 * * 1',
        prompt:
          'Review my owner’s open deals with the pipeline-hygiene skill and list the ones that need attention, biggest first. Change nothing in the CRM.'
      }
    ],
    events: [],
    skills: ['pipeline-hygiene'],
    example: [
      '4 deals need you: Contoso ($48k) closed “last Friday” but is still open.',
      'Fabrikam has had no activity for 21 days. Suggested step: check in on the trial.'
    ]
  },
  {
    id: 'proposal-writer',
    category: 'sales',
    name: 'Proposal writer',
    line: 'Drafts proposals and quotes from discovery notes.',
    firstChat:
      'Asks for your discovery notes and pricing, then drafts a proposal you can edit: problem, approach, scope, timeline, price and next steps.',
    mascot: 'D1',
    watches: 'Discovery notes, pricing sheets and past proposals you hand it',
    does: 'Drafts a proposal in your words, with a price table and clear next steps, saved as a document.',
    reports: 'Here, with the draft saved next to your files',
    connectors: [],
    schedules: [],
    events: [],
    skills: ['proposal-outline'],
    example: [
      'Draft saved: Northwind HVAC retrofit proposal, 4 pages, 3 pricing options.',
      'Open question: is commissioning in scope? Your notes say both.'
    ]
  }
]
