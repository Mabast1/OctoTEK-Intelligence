// Pintella role pack: building and HVAC engineering (the Helix Earth pilot). Project files live in
// OneDrive, SharePoint, Notion, Google Drive or a local folder, so each colleague reads them from there.
import type { BotTemplate } from '../bot-templates'

const PROJECT_FILE_APPS = ['one_drive', 'share_point', 'notion'] as const

export const BOT_TEMPLATES_BUILDING_HVAC: readonly BotTemplate[] = [
  {
    id: 'submittal-reviewer',
    category: 'engineering',
    name: 'Submittal reviewer',
    line: 'Checks equipment submittals against the spec and the schedule.',
    firstChat:
      'Asks which project folder holds the spec and submittals, then reviews the newest submittal and lists every deviation with the spec paragraph it breaks.',
    mascot: 'G1',
    watches: 'Submittals and spec sections in the project folder you pick',
    does: 'Compares each submittal with the spec and equipment schedule, and drafts review comments. Sends nothing.',
    reports: 'Here, when you hand it a submittal',
    connectors: ['composio'],
    apps: PROJECT_FILE_APPS,
    schedules: [],
    events: [],
    skills: ['submittal-review'],
    example: [
      'AHU-2 submittal: 3 deviations. Cooling capacity 38.2 MBH vs 42 MBH required (23 73 13, 2.4.B).',
      'Motor is 208V/3ph; schedule says 460V/3ph. Mark “Revise and resubmit”?'
    ]
  },
  {
    id: 'load-calc-checker',
    category: 'engineering',
    name: 'Load calc checker',
    line: 'Finds missing inputs and odd numbers in a load calc.',
    firstChat:
      'Reads the load calc report or spreadsheet you point it to and lists the rooms to look at first, with the reason for each.',
    mascot: 'B1',
    watches: 'Load calc reports and spreadsheets you hand it',
    does: 'Checks inputs, units and design conditions, and flags values outside normal ranges for the space type.',
    reports: 'Here, when you hand it a load calc',
    connectors: ['composio'],
    apps: PROJECT_FILE_APPS,
    schedules: [],
    events: [],
    skills: ['load-calc-check'],
    example: [
      'Conference 214: 180 sq ft/ton, about half the usual range. Occupancy is 40 people in 600 sq ft.',
      'Outdoor air for Classroom 3 is 0 cfm; 62.1 needs about 340 cfm.'
    ]
  },
  {
    id: 'equipment-schedule-builder',
    category: 'engineering',
    name: 'Equipment schedule builder',
    line: 'Builds and checks the equipment schedule spreadsheet.',
    firstChat:
      'Asks for the selections, spec and drawing list, then builds a draft equipment schedule and lists tags that don’t match the drawings.',
    mascot: 'H1',
    watches: 'Equipment selections, the spec and the drawing list',
    does: 'Builds or updates the schedule (tags, capacities, electrical data, weights) and flags mismatched tags.',
    reports: 'Here, with the spreadsheet saved next to your files',
    connectors: ['composio'],
    apps: PROJECT_FILE_APPS,
    schedules: [],
    events: [],
    skills: ['equipment-schedule'],
    example: [
      'Saved Equipment Schedule.xlsx: 14 units across AHU, RTU, EF and VAV tabs.',
      'EF-4 is on M-201 but not in the selections. Missing, or removed?'
    ]
  },
  {
    id: 'project-tracker',
    category: 'engineering',
    name: 'Project tracker',
    line: 'Keeps open RFIs, submittals and action items in one weekly list.',
    firstChat:
      'Reads the project folder or Notion page you pick and lists what is open now: RFIs, submittals waiting on review and overdue action items.',
    mascot: 'A1',
    watches: 'RFI and submittal logs and meeting notes in the project folder or Notion',
    does: 'Lists what is open, who owes it and how long it has waited, oldest first.',
    reports: 'Here, Mondays at 8 AM',
    connectors: ['composio'],
    apps: PROJECT_FILE_APPS,
    schedules: [
      {
        id: 'weekly-open-items',
        when: 'Mondays at 8 AM',
        what: 'Open RFIs, submittals and action items',
        rrule: '0 8 * * 1',
        prompt:
          'Read the RFI log, submittal log and latest meeting notes in the project folder my owner picked. List what is open with the rfi-submittal-log skill, oldest first, then a short brief with the status-brief skill.'
      }
    ],
    events: [],
    skills: ['rfi-submittal-log', 'status-brief'],
    example: [
      'RFI-017 (duct routing at grid C4) has waited 9 days on the architect.',
      '2 submittals due back this week: VRF system and fire dampers.'
    ]
  }
]
