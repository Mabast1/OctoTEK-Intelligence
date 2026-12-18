// Meeting notes, written by Claude in the colleague's own voice right after the call, so they
// arrive even when the owner's computer is closed.
import Anthropic from '@anthropic-ai/sdk'

export type MeetingNotes = {
  summary: string
  decisions: string[]
  actionItems: { task: string; owner: string; due: string }[]
  openQuestions: string[]
  highlights: { at: string; text: string }[]
}

export type NotesInput = {
  colleague: { name: string; role: string; soul: string }
  ownerName: string
  title: string
  startedAt: number
  attendees: string[]
  transcript: string
}

export type NotesWriter = (input: NotesInput) => Promise<MeetingNotes>

const NOTES_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'decisions', 'actionItems', 'openQuestions', 'highlights'],
  properties: {
    summary: { type: 'string' },
    decisions: { type: 'array', items: { type: 'string' } },
    actionItems: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['task', 'owner', 'due'],
        properties: { task: { type: 'string' }, owner: { type: 'string' }, due: { type: 'string' } }
      }
    },
    openQuestions: { type: 'array', items: { type: 'string' } },
    highlights: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['at', 'text'],
        properties: { at: { type: 'string' }, text: { type: 'string' } }
      }
    }
  }
} as const

// Longer calls are cut from the middle, never the start or the end, with a marker the model sees.
const MAX_TRANSCRIPT_CHARS = 600_000

export function fitTranscript(text: string): string {
  if (text.length <= MAX_TRANSCRIPT_CHARS) {
    return text
  }
  const half = Math.floor(MAX_TRANSCRIPT_CHARS / 2)
  return `${text.slice(0, half)}\n[... the middle of the call is left out for length ...]\n${text.slice(-half)}`
}

function systemPrompt(input: NotesInput): string {
  const soul = input.colleague.soul.trim()
  return [
    `You are ${input.colleague.name}, ${input.ownerName}'s ${input.colleague.role || 'colleague'}. You attended this meeting and now write the notes ${input.ownerName} will read.`,
    soul ? `Who you are, in your own words:\n${soul.slice(0, 4000)}` : '',
    'Write only what the transcript supports. Never invent names, numbers, dates or commitments. If something is unclear, say so in openQuestions.',
    'summary: 3 to 6 plain sentences on what the meeting was for and what came of it. Use American English and no em dashes.',
    'decisions: each a short sentence of something the group agreed.',
    'actionItems: each task as an imperative sentence, owner as the person named in the call (or "Unassigned"), due as said in the call (or "").',
    'highlights: the 3 to 8 moments worth jumping back to, with "at" as the [m:ss] time from the transcript.',
    'Lists may be empty. A very short or silent call gets a one-sentence summary saying so.'
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function claudeNotesWriter(apiKey: string, model = 'claude-opus-5-5'): NotesWriter {
  const client = new Anthropic({ apiKey })
  return async (input) => {
    const user = [
      `Meeting: ${input.title}`,
      `Started: ${new Date(input.startedAt).toISOString()}`,
      input.attendees.length ? `People in the call: ${input.attendees.join(', ')}` : '',
      '',
      '<transcript>',
      fitTranscript(input.transcript) || '(nobody spoke)',
      '</transcript>'
    ].join('\n')
    const message = await client.beta.messages
      .stream({
        model,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: NOTES_SCHEMA } },
        system: systemPrompt(input),
        messages: [{ role: 'user', content: user }]
      })
      .finalMessage()
    if (message.stop_reason === 'refusal') {
      throw new Error('notes_refused')
    }
    const text = message.content
      .flatMap((block) => (block.type === 'text' ? [block.text] : []))
      .join('')
    return normalizeNotes(JSON.parse(text))
  }
}

/** Keeps only well-formed fields, so a stored note always renders. */
export function normalizeNotes(value: unknown): MeetingNotes {
  const record = (value ?? {}) as Record<string, unknown>
  const strings = (list: unknown) =>
    Array.isArray(list)
      ? list.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      : []
  const objects = (list: unknown) =>
    Array.isArray(list)
      ? list.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
      : []
  return {
    summary: typeof record.summary === 'string' ? record.summary.trim() : '',
    decisions: strings(record.decisions),
    actionItems: objects(record.actionItems)
      .filter((item) => typeof item.task === 'string' && item.task.trim())
      .map((item) => ({
        task: String(item.task).trim(),
        owner:
          typeof item.owner === 'string' && item.owner.trim() ? item.owner.trim() : 'Unassigned',
        due: typeof item.due === 'string' ? item.due.trim() : ''
      })),
    openQuestions: strings(record.openQuestions),
    highlights: objects(record.highlights)
      .filter((item) => typeof item.text === 'string')
      .map((item) => ({
        at: typeof item.at === 'string' ? item.at : '',
        text: String(item.text).trim()
      }))
  }
}

/** The notes as Markdown, for the colleague's memory and for copying. */
export function notesMarkdown(title: string, when: string, notes: MeetingNotes): string {
  const section = (heading: string, items: string[]) =>
    items.length ? `\n## ${heading}\n\n${items.map((item) => `- ${item}`).join('\n')}\n` : ''
  return [
    `# ${title}`,
    '',
    when,
    '',
    '## Summary',
    '',
    notes.summary || 'No summary.',
    section('Decisions', notes.decisions),
    section(
      'Action items',
      notes.actionItems.map(
        (item) => `${item.task} (${item.owner}${item.due ? `, ${item.due}` : ''})`
      )
    ),
    section('Open questions', notes.openQuestions),
    section(
      'Highlights',
      notes.highlights.map((item) => `${item.at ? `[${item.at}] ` : ''}${item.text}`)
    )
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
