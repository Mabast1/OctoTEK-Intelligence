// What the desktop may send, checked and trimmed before anything is stored.
import { findMeetingLink, type MeetingLink } from './meeting-links'
import type { AnswersMode, InvitePolicy, SpeakingMode } from './types'
import { isVoiceId } from './voices'

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const POLICIES: InvitePolicy[] = ['me', 'my_domain', 'anyone']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COLOR = /^#[0-9a-f]{6}$/i
const LANGUAGE = /^[a-z]{2,3}([-_][a-z0-9]{2,8})?$/i
const BOT_ID = /^[\w.:-]{1,128}$/

function text(value: unknown, max: number): string | undefined {
  return typeof value === 'string' ? value.trim().slice(0, max) : undefined
}

function validZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

export function isBotId(value: string): boolean {
  return BOT_ID.test(value)
}

export type AccountInput = {
  ownerName: string
  ownerEmails: string[]
  timeZone: string
  handle: string
}

export function parseAccountInput(body: unknown): Result<AccountInput> {
  const input = (body ?? {}) as Record<string, unknown>
  const ownerName = text(input.ownerName, 80) ?? ''
  const emails = Array.isArray(input.ownerEmails) ? input.ownerEmails : []
  const ownerEmails = [
    ...new Set(
      emails
        .map((entry) => text(entry, 254)?.toLowerCase() ?? '')
        .filter((entry) => EMAIL.test(entry))
    )
  ].slice(0, 10)
  const timeZone = text(input.timeZone, 64) || 'UTC'
  if (!validZone(timeZone)) {
    return { ok: false, error: 'invalid_time_zone' }
  }
  if (ownerEmails.length === 0) {
    return { ok: false, error: 'owner_email_required' }
  }
  const handle = text(input.handle, 40) || ownerName || ownerEmails[0]!.split('@')[0]!
  return { ok: true, value: { ownerName, ownerEmails, timeZone, handle } }
}

export type ColleagueInput = {
  name: string
  role: string
  soul: string
  color?: string
  joinMessage?: string
  language: string
  invitePolicy: InvitePolicy
  voiceId?: string
  speaking?: SpeakingMode
  answers?: AnswersMode
}

export function parseColleagueInput(body: unknown): Result<ColleagueInput> {
  const input = (body ?? {}) as Record<string, unknown>
  const name = text(input.name, 60) ?? ''
  if (!name) {
    return { ok: false, error: 'name_required' }
  }
  const color = text(input.color, 7)
  const joinMessage = text(input.joinMessage, 500)
  const language = text(input.language, 16) || 'en'
  const policy = input.invitePolicy as InvitePolicy
  return {
    ok: true,
    value: {
      name,
      role: text(input.role, 60) ?? '',
      soul: text(input.soul, 12_000) ?? '',
      ...(color && COLOR.test(color) ? { color } : {}),
      ...(joinMessage ? { joinMessage } : {}),
      language: LANGUAGE.test(language) ? language : 'en',
      invitePolicy: POLICIES.includes(policy) ? policy : 'me',
      ...(typeof input.voiceId === 'string' && isVoiceId(input.voiceId)
        ? { voiceId: input.voiceId }
        : {}),
      ...(input.speaking === 'off' || input.speaking === 'addressed'
        ? { speaking: input.speaking }
        : {}),
      ...(input.answers === 'owner' || input.answers === 'anyone' ? { answers: input.answers } : {})
    }
  }
}

export type JoinInput = { link: MeetingLink; botIds: string[]; title?: string; start?: number }

export function parseJoinInput(body: unknown, now: number): Result<JoinInput> {
  const input = (body ?? {}) as Record<string, unknown>
  const link = findMeetingLink(text(input.url, 4000) ?? '')
  if (!link) {
    return { ok: false, error: 'invalid_link' }
  }
  const botIds = (Array.isArray(input.botIds) ? input.botIds : [])
    .filter((entry): entry is string => typeof entry === 'string' && isBotId(entry))
    .slice(0, 5)
  if (botIds.length === 0) {
    return { ok: false, error: 'no_colleagues' }
  }
  const start =
    typeof input.start === 'number' && Number.isFinite(input.start) ? input.start : undefined
  if (start !== undefined && (start < now - 6 * 3600_000 || start > now + 366 * 24 * 3600_000)) {
    return { ok: false, error: 'invalid_start' }
  }
  const title = text(input.title, 200)
  return {
    ok: true,
    value: { link, botIds, ...(title ? { title } : {}), ...(start !== undefined ? { start } : {}) }
  }
}
