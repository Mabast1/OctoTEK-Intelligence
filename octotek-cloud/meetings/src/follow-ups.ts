// What a colleague does around a call besides talking: the decisions, actions and questions it
// notices while the call runs, and the follow-up email it drafts for its owner after. Both are
// written by Claude; neither sends anything anywhere.
import Anthropic from '@anthropic-ai/sdk'
import type { MeetingNotes } from './notes'

/** What the colleague has noticed so far in a running call. */
export type Noticed = {
  decisions: string[]
  actionItems: { task: string; owner: string }[]
  openQuestions: string[]
  /** Transcript lines it had read when this was written. */
  lines: number
  at: number
}

export type NoticeInput = {
  colleagueName: string
  ownerName: string
  title: string
  /** The call so far, "[m:ss] Name: words" per line. */
  transcript: string
  previous: Pick<Noticed, 'decisions' | 'actionItems' | 'openQuestions'> | null
}

export type NoticeWriter = (
  input: NoticeInput
) => Promise<Pick<Noticed, 'decisions' | 'actionItems' | 'openQuestions'>>

/** A follow-up email the owner can edit and send themselves. */
export type FollowUpDraft = { subject: string; body: string; to: string[]; at: number }

export type FollowUpInput = {
  ownerName: string
  title: string
  when: string
  people: string[]
  notes: MeetingNotes
}

export type FollowUpWriter = (input: FollowUpInput) => Promise<{ subject: string; body: string }>

/** Only the newest part of a long call is read live; the earlier part is already in the list. */
const MAX_LIVE_CHARS = 40_000
const MAX_ITEMS = 12

const NOTICED_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['decisions', 'actionItems', 'openQuestions'],
  properties: {
    decisions: { type: 'array', items: { type: 'string' } },
    actionItems: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['task', 'owner'],
        properties: { task: { type: 'string' }, owner: { type: 'string' } }
      }
    },
    openQuestions: { type: 'array', items: { type: 'string' } }
  }
} as const

const FOLLOW_UP_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['subject', 'body'],
  properties: { subject: { type: 'string' }, body: { type: 'string' } }
} as const

const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max) : text)

/** Keeps only well-formed, short, distinct items, so the live list always renders. */
export function normalizeNoticed(
  value: unknown
): Pick<Noticed, 'decisions' | 'actionItems' | 'openQuestions'> {
  const record = (value ?? {}) as Record<string, unknown>
  const strings = (list: unknown) =>
    Array.isArray(list)
      ? [
          ...new Set(
            list
              .filter((item): item is string => typeof item === 'string')
              .map((item) => clip(item.trim(), 300))
              .filter(Boolean)
          )
        ].slice(0, MAX_ITEMS)
      : []
  const actions = Array.isArray(record.actionItems)
    ? record.actionItems
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .filter((item) => typeof item.task === 'string' && item.task.trim())
        .map((item) => ({
          task: clip(String(item.task).trim(), 300),
          owner:
            typeof item.owner === 'string' && item.owner.trim()
              ? clip(item.owner.trim(), 80)
              : 'Unassigned'
        }))
        .slice(0, MAX_ITEMS)
    : []
  return {
    decisions: strings(record.decisions),
    actionItems: actions,
    openQuestions: strings(record.openQuestions)
  }
}

export function noticePrompt(input: NoticeInput): { system: string; user: string } {
  const transcript =
    input.transcript.length > MAX_LIVE_CHARS
      ? `...\n${input.transcript.slice(-MAX_LIVE_CHARS)}`
      : input.transcript
  return {
    system: [
      `You are ${input.colleagueName}, ${input.ownerName}'s colleague, listening to a live video call. Keep a short running list of what the call has settled so far, for ${input.ownerName} to glance at.`,
      'decisions: things the group clearly agreed. actionItems: tasks someone took on or was given, as short imperative sentences, owner as the person named (or "Unassigned"). openQuestions: questions raised and not answered yet.',
      'Return the whole updated list. Keep earlier items unless the call has since changed or answered them (an answered question leaves openQuestions). Write only what the transcript supports. Each item under 20 words. American English, no em dashes. Lists may be empty.'
    ].join('\n\n'),
    user: [
      `Meeting: ${input.title}`,
      input.previous
        ? `The list so far:\n${JSON.stringify(input.previous)}`
        : 'The list so far is empty.',
      '',
      '<transcript>',
      transcript || '(nobody has spoken yet)',
      '</transcript>'
    ].join('\n')
  }
}

export function followUpPrompt(input: FollowUpInput): { system: string; user: string } {
  const notes = input.notes
  const list = (heading: string, items: string[]) =>
    items.length ? `${heading}:\n${items.map((item) => `- ${item}`).join('\n')}` : ''
  return {
    system: [
      `Write the follow-up email ${input.ownerName} sends to the people in a meeting, right after it. It goes out under ${input.ownerName}'s name, so write as ${input.ownerName}, in the first person.`,
      'Friendly and brief: a one-line thank you, a short recap, the decisions, then the next steps with who owns each and when, then any open questions. Plain text, short paragraphs and "- " lists. No subject line in the body. Sign off with the first name only.',
      'Use only what the notes say. Never invent names, dates, numbers or promises. American English, no em dashes.',
      'subject: under 70 characters, starting with "Follow-up:" and the meeting name.'
    ].join('\n\n'),
    user: [
      `Meeting: ${input.title}`,
      `When: ${input.when}`,
      input.people.length ? `People in the call: ${input.people.join(', ')}` : '',
      '',
      `Summary:\n${notes.summary}`,
      list('Decisions', notes.decisions),
      list(
        'Action items',
        notes.actionItems.map(
          (item) => `${item.task} (${item.owner}${item.due ? `, ${item.due}` : ''})`
        )
      ),
      list('Open questions', notes.openQuestions)
    ]
      .filter(Boolean)
      .join('\n\n')
  }
}

async function structured(
  client: Anthropic,
  model: string,
  effort: 'low' | 'medium',
  schema: Record<string, unknown>,
  prompt: { system: string; user: string }
): Promise<unknown> {
  const message = await client.beta.messages
    .stream({
      model,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort, format: { type: 'json_schema', schema } },
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }]
    })
    .finalMessage()
  if (message.stop_reason === 'refusal') {
    throw new Error('refused')
  }
  return JSON.parse(
    message.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('')
  )
}

export function claudeNoticeWriter(apiKey: string, model = 'claude-opus-5-5'): NoticeWriter {
  const client = new Anthropic({ apiKey })
  return async (input) =>
    normalizeNoticed(await structured(client, model, 'low', NOTICED_SCHEMA, noticePrompt(input)))
}

export function claudeFollowUpWriter(apiKey: string, model = 'claude-opus-5-5'): FollowUpWriter {
  const client = new Anthropic({ apiKey })
  return async (input) => {
    const value = (await structured(
      client,
      model,
      'medium',
      FOLLOW_UP_SCHEMA,
      followUpPrompt(input)
    )) as { subject?: unknown; body?: unknown }
    const subject = typeof value.subject === 'string' ? value.subject.trim() : ''
    const body = typeof value.body === 'string' ? value.body.trim() : ''
    if (!body) {
      throw new Error('empty_follow_up')
    }
    return { subject: clip(subject || `Follow-up: ${input.title}`, 120), body: clip(body, 8000) }
  }
}

/** A call is read again once this many new lines came in, and no more often than this. */
export const NOTICE_EVERY_LINES = 6
export const NOTICE_EVERY_MS = 60_000
/** A run that started this long ago without finishing is taken as lost. */
export const NOTICE_STALE_MS = 3 * 60_000

export function noticeDue(
  record: (Noticed & { running?: number }) | undefined,
  lines: number,
  now: number
): boolean {
  if (record?.running && now - record.running < NOTICE_STALE_MS) {
    return false
  }
  const seen = record?.lines ?? 0
  const at = record?.at ?? 0
  return lines - seen >= NOTICE_EVERY_LINES && now - at >= NOTICE_EVERY_MS
}
