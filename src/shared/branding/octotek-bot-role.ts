// OctoTEK: a colleague's role, shown as a small badge by its name. Kept in one file so upstream merges
// stay clean. The owner can type their own (Bot.role); without one, it is picked here from the
// colleague's name and the first paragraph of its SOUL.md, with no model call, so it is instant,
// free, works offline and never changes unless the words do.

/** The longest role the owner can type. */
export const BOT_ROLE_MAX_LENGTH = 24

/**
 * Role titles, as shown, longest phrases first so "Help Desk" wins over "Desk". Each is matched as
 * whole words, with the listed spellings (lower case) that mean it.
 */
const ROLE_TITLES: readonly (readonly [title: string, ...spellings: string[]])[] = [
  ['Chief of Staff', 'chief of staff'],
  ['Help Desk', 'help desk', 'helpdesk', 'service desk', 'it support'],
  ['Release Manager', 'release manager'],
  ['Product Manager', 'product manager'],
  ['Project Manager', 'project manager'],
  ['Account Manager', 'account manager'],
  ['Community Manager', 'community manager'],
  ['Social Media', 'social media manager'],
  ['Customer Success', 'customer success'],
  ['Data Analyst', 'data analyst'],
  ['DevOps', 'devops', 'sre', 'site reliability'],
  ['QA', 'qa', 'tester', 'quality assurance'],
  ['Engineer', 'engineer', 'developer', 'programmer', 'coder'],
  ['Architect', 'architect'],
  ['Strategist', 'strategist'],
  ['Analyst', 'analyst'],
  ['Researcher', 'researcher'],
  ['Designer', 'designer'],
  ['Copywriter', 'copywriter'],
  ['Writer', 'writer', 'author'],
  ['Editor', 'editor'],
  ['Marketer', 'marketer'],
  ['Recruiter', 'recruiter'],
  ['Accountant', 'accountant'],
  ['Bookkeeper', 'bookkeeper'],
  ['Advisor', 'advisor', 'adviser', 'consultant'],
  ['Coach', 'coach'],
  ['Tutor', 'tutor', 'teacher', 'mentor'],
  ['Reviewer', 'reviewer'],
  ['Coordinator', 'coordinator'],
  ['Scheduler', 'scheduler'],
  ['Planner', 'planner'],
  ['Concierge', 'concierge', 'receptionist'],
  ['Manager', 'manager'],
  ['Assistant', 'assistant', 'secretary'],
  ['Support', 'support agent', 'support rep'],
  ['Admin', 'admin', 'administrator']
]

/** What the colleague works on, when no title is named: the topic with the most hits wins. */
const ROLE_TOPICS: readonly (readonly [title: string, words: readonly string[]])[] = [
  [
    'Engineer',
    [
      'code',
      'coding',
      'bug',
      'bugs',
      'repo',
      'repository',
      'pull request',
      'refactor',
      'deploy',
      'api',
      'backend',
      'frontend',
      'build',
      'typescript',
      'python'
    ]
  ],
  [
    'Help Desk',
    ['password', 'laptop', 'vpn', 'printer', 'device', 'devices', 'it', 'wifi', 'access request']
  ],
  ['Support', ['ticket', 'tickets', 'customer', 'customers', 'complaint', 'refund', 'faq']],
  [
    'Sales',
    ['lead', 'leads', 'prospect', 'prospects', 'outreach', 'pipeline', 'deal', 'deals', 'crm']
  ],
  ['Marketer', ['campaign', 'campaigns', 'seo', 'marketing', 'brand', 'ads', 'newsletter']],
  ['Writer', ['blog', 'article', 'articles', 'copy', 'content', 'post', 'posts']],
  ['Designer', ['design', 'figma', 'mockup', 'mockups', 'logo', 'ui', 'ux']],
  ['Finance', ['invoice', 'invoices', 'expense', 'expenses', 'payroll', 'budget', 'bookkeeping']],
  ['Recruiter', ['hiring', 'hire', 'candidate', 'candidates', 'interview', 'resume', 'recruiting']],
  ['Legal', ['contract', 'contracts', 'legal', 'compliance', 'nda', 'policy']],
  ['Analyst', ['report', 'reports', 'metrics', 'dashboard', 'data', 'analysis', 'analytics']],
  ['Researcher', ['research', 'investigate', 'sources', 'findings']],
  ['Strategist', ['strategy', 'roadmap', 'positioning', 'growth', 'plan', 'planning']],
  ['Assistant', ['calendar', 'meeting', 'meetings', 'inbox', 'email', 'emails', 'reminder']],
  ['Tutor', ['lesson', 'lessons', 'student', 'students', 'course', 'teach', 'learn']],
  ['Triage', ['triage', 'incoming', 'routing', 'sort']],
  ['Release Manager', ['release', 'releases', 'changelog', 'version']],
  ['Docs', ['docs', 'documentation', 'readme', 'guide', 'guides']],
  [
    'Ops',
    ['disk', 'server', 'servers', 'uptime', 'monitor', 'monitors', 'backup', 'backups', 'cache']
  ]
]

const words = (text: string): string =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `

/** Where a role title first shows in `text`, or null. */
function firstTitle(text: string): { title: string; at: number } | null {
  const haystack = words(text)
  let best: { title: string; at: number } | null = null
  for (const [title, ...spellings] of ROLE_TITLES) {
    for (const spelling of spellings) {
      const at = haystack.indexOf(` ${spelling} `)
      // Earlier wins; at the same place the longer phrase (listed first) is kept.
      if (at !== -1 && (best === null || at < best.at)) {
        best = { title, at }
      }
    }
  }
  return best
}

/** A title that ends the name ("OctoCRM Strategist", "IT Help Desk"), or null. */
function titleEndingName(name: string): string | null {
  const haystack = words(name)
  for (const [title, ...spellings] of ROLE_TITLES) {
    if (spellings.some((spelling) => haystack.endsWith(` ${spelling} `))) {
      return title
    }
  }
  return null
}

function topicRole(text: string): string | null {
  const haystack = words(text)
  let best: { title: string; hits: number } | null = null
  for (const [title, topicWords] of ROLE_TOPICS) {
    let hits = 0
    for (const word of topicWords) {
      let from = haystack.indexOf(` ${word} `)
      while (from !== -1) {
        hits += 1
        from = haystack.indexOf(` ${word} `, from + 1)
      }
    }
    if (hits > 0 && (best === null || hits > best.hits)) {
      best = { title, hits }
    }
  }
  return best?.title ?? null
}

/**
 * A short role (one or two words) for a colleague, from what its owner wrote: a title ending its
 * name, else the first title its description names, else what its description and name talk about
 * most. Null when nothing fits, and the badge then stays hidden.
 */
export function suggestBotRole(name: string, description: string | null): string | null {
  return (
    titleEndingName(name) ??
    (description ? firstTitle(description)?.title : null) ??
    topicRole(`${name} ${description ?? ''}`) ??
    null
  )
}

/** The role the owner typed, trimmed and capped; empty means none was typed. */
export function cleanBotRole(role: string): string {
  return role.replace(/\s+/g, ' ').trim().slice(0, BOT_ROLE_MAX_LENGTH).trim()
}

/** The role its badge shows: the owner's own when set, else the suggestion. */
export function botRoleLabel(
  bot: { name: string; role?: string | null },
  description: string | null
): string | null {
  const own = bot.role ? cleanBotRole(bot.role) : ''
  return own || suggestBotRole(bot.name, description)
}

/** Badge colors, brand pink first. Each has light and dark text tuned in octotek-brand.css. */
export const BOT_ROLE_COLORS = [
  'pink',
  'orange',
  'amber',
  'green',
  'teal',
  'blue',
  'violet',
  'slate'
] as const

export type BotRoleColor = (typeof BOT_ROLE_COLORS)[number]

export function isBotRoleColor(value: unknown): value is BotRoleColor {
  return BOT_ROLE_COLORS.some((color) => color === value)
}

/** Picked roles spread over the palette so common teams don't share a color. */
const PICKED_ROLE_COLORS: Readonly<Record<string, BotRoleColor>> = {
  engineer: 'blue',
  devops: 'blue',
  architect: 'blue',
  qa: 'teal',
  strategist: 'violet',
  'product manager': 'violet',
  'chief of staff': 'violet',
  'help desk': 'teal',
  support: 'teal',
  'customer success': 'teal',
  sales: 'green',
  'account manager': 'green',
  finance: 'green',
  accountant: 'green',
  bookkeeper: 'green',
  designer: 'orange',
  marketer: 'orange',
  'social media': 'orange',
  writer: 'amber',
  copywriter: 'amber',
  editor: 'amber',
  docs: 'amber',
  analyst: 'slate',
  'data analyst': 'slate',
  researcher: 'slate',
  ops: 'slate',
  legal: 'slate',
  assistant: 'pink',
  concierge: 'pink',
  recruiter: 'pink'
}

/** The color a role gets on its own: a known role's, else one from its letters, so it never changes. */
export function autoBotRoleColor(role: string): BotRoleColor {
  const key = role.toLowerCase().replace(/\s+/g, ' ').trim()
  const known = PICKED_ROLE_COLORS[key]
  if (known) {
    return known
  }
  let hash = 0
  for (const char of key) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return BOT_ROLE_COLORS[hash % BOT_ROLE_COLORS.length]
}

/** The badge's color: the owner's pick when set, else the role's own. */
export function botRoleColor(bot: { roleColor?: string | null }, role: string): BotRoleColor {
  return isBotRoleColor(bot.roleColor) ? bot.roleColor : autoBotRoleColor(role)
}
