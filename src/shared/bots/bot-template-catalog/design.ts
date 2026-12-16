// Pintella role pack: product and visual design.
import type { BotTemplate } from '../bot-templates'

export const BOT_TEMPLATES_DESIGN: readonly BotTemplate[] = [
  {
    id: 'design-critic',
    category: 'design',
    name: 'Design critic',
    line: 'Gives clear, specific feedback on a screen or mockup.',
    firstChat:
      'Asks for a screenshot, file or Figma link, then critiques it: what works, what to fix first, and why.',
    mascot: 'D1',
    watches: 'Screens, mockups and Figma frames you hand it',
    does: 'Reviews hierarchy, consistency, copy and accessibility, and ranks the fixes by impact.',
    reports: 'Here, when you hand it a design',
    connectors: ['composio'],
    apps: ['figma'],
    schedules: [],
    events: [],
    skills: ['design-critique'],
    example: [
      'Checkout: the primary button competes with “Save for later”. Make one of them quiet.',
      'Gray helper text is 3.1:1 on white; it needs 4.5:1.'
    ]
  },
  {
    id: 'research-synthesizer',
    category: 'design',
    name: 'Research synthesizer',
    line: 'Turns interviews and feedback into themes with quotes.',
    firstChat:
      'Asks for interview notes, survey answers or a folder of feedback, then groups it into themes with counts and quotes.',
    mascot: 'N1',
    watches: 'Interview notes, transcripts and survey results you hand it',
    does: 'Finds themes, counts people per theme, picks quotes and writes what it means for the design.',
    reports: 'Here, as a short research summary',
    connectors: ['composio'],
    apps: ['notion'],
    schedules: [],
    events: [],
    skills: ['research-synthesis', 'feedback-themes'],
    example: [
      'Top theme (7 of 9 people): nobody found the export button on the first try.',
      '“I thought it saved automatically.” 5 people said something close.'
    ]
  },
  {
    id: 'handoff-spec-writer',
    category: 'design',
    name: 'Handoff spec writer',
    line: 'Writes the developer handoff for a finished design.',
    firstChat:
      'Asks for the final design, then writes its handoff spec: layout, tokens, states, edge cases and copy.',
    mascot: 'J1',
    watches: 'Final designs you hand it',
    does: 'Writes a handoff spec developers can build from, and lists the questions they would otherwise ask.',
    reports: 'Here, with the spec saved next to your files',
    connectors: ['composio'],
    apps: ['figma'],
    schedules: [],
    events: [],
    skills: ['handoff-spec'],
    example: [
      'Spec saved: Settings page, 6 states including empty, loading and error.',
      'Undefined: what the list shows past 200 items. Paginate or scroll?'
    ]
  }
]
