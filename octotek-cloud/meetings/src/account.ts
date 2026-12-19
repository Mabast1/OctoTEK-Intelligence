// One account's meetings: its colleagues' profiles, the calls they are going to or have been in,
// what Recall reports about each, the live transcript and the notes after. Runs on a Kv so the
// same logic is tested on a Map and served from the account's Durable Object.
import { occurrences, type InviteEvent } from './ics'
import {
  noticeDue,
  type FollowUpDraft,
  type FollowUpWriter,
  type Noticed,
  type NoticeWriter
} from './follow-ups'
import type { InviteMail } from './invite-mail'
import type { Kv } from './kv'
import { meetingKey, type MeetingLink } from './meeting-links'
import type { NotesWriter } from './notes'
import { RecallError, type BotRequest, type RecallBot } from './recall'
import {
  mergeInto,
  transcriptText,
  utteranceOf,
  type RecallTranscriptEvent,
  type TranscriptLine
} from './transcript'
import type {
  AccountSettings,
  Attendance,
  AttendanceState,
  ColleagueProfile,
  LiveEvent,
  Meeting,
  MeetingDetail,
  MeetingState,
  Series
} from './types'

export type RecallPort = {
  createBot(request: BotRequest, now?: number): Promise<RecallBot>
  rescheduleBot(botId: string, joinAt: number): Promise<RecallBot>
  deleteScheduledBot(botId: string): Promise<void>
  leaveCall(botId: string): Promise<void>
  deleteMedia(botId: string): Promise<void>
}

export type AccountDeps = {
  account: string
  productName: string
  now: () => number
  randomId: () => string
  recall: RecallPort | null
  tileUrl: (meetingId: string, botId: string, expiresAt: number) => Promise<string>
  realtimeUrl: (meetingId: string) => Promise<string>
  notes: NotesWriter | null
  broadcast: (meetingId: string, event: LiveEvent) => void
  /** Hears the call for colleagues that answer out loud. */
  voice?: {
    heard: (meetingId: string, speaker: string, text: string) => Promise<void>
    partial: (meetingId: string, speaker: string, text: string) => void
    joined: (meetingId: string, botId: string) => Promise<void>
  }
  /** Keeps a running list of what the call settled; null skips it. */
  notice?: NoticeWriter | null
  followUp?: FollowUpWriter | null
  /** Runs work past the request that started it. */
  background?: (work: Promise<void>) => void
  /** The colleague's still picture (base64 JPEG), its camera until the live tile is up. */
  still?: (botId: string) => Promise<string | null>
}

/** Bots are booked this far ahead; further-out invites wait in the schedule. */
export const BOOKING_HORIZON_MS = 7 * 24 * 3600_000
/** A bot is asked to be in the call this long before the start. */
export const JOIN_EARLY_MS = 60_000
const MAX_BOT_ATTEMPTS = 6
const SINGLE = 0
const MAX_NOTES_ATTEMPTS = 4
const PUBLIC_MAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'proton.me',
  'protonmail.com'
])

export type InviteOutcome =
  | { kind: 'scheduled' | 'updated' | 'cancelled' | 'needs_approval'; meetingIds: string[] }
  | { kind: 'ignored'; reason: string }

const KEY = {
  settings: 'settings',
  colleague: (botId: string) => `colleague:${botId}`,
  meeting: (id: string) => `meeting:${id}`,
  byInvite: (uid: string, occurrence: number) => `invite:${uid}:${occurrence}`,
  series: (uid: string) => `series:${uid}`,
  line: (id: string, seq: number) => `line:${id}:${String(seq).padStart(8, '0')}`,
  noticed: (id: string) => `noticed:${id}`,
  followUp: (id: string) => `follow-up:${id}`
}

/** Everything kept about one meeting besides the meeting itself, by key prefix. */
const meetingPrefixes = (id: string) => [
  `line:${id}:`,
  `voice-brief:${id}:`,
  `voice-engaged:${id}`,
  `voice-interrupted:${id}`,
  `stage:${id}:`,
  `stage-log:${id}:`,
  `demo-running:${id}:`,
  `browser-page:${id}:`
]

/** Enough for a laptop, a phone and a room or two. */
const MAX_CALL_NAMES = 12

export class MeetingsAccount {
  constructor(
    private readonly kv: Kv,
    private readonly deps: AccountDeps
  ) {}

  // ---- settings and colleagues -------------------------------------------------------------

  settings(): Promise<AccountSettings | undefined> {
    return this.kv.get<AccountSettings>(KEY.settings)
  }

  async saveSettings(settings: AccountSettings): Promise<void> {
    await this.kv.put(KEY.settings, settings)
  }

  colleague(botId: string): Promise<ColleagueProfile | undefined> {
    return this.kv.get<ColleagueProfile>(KEY.colleague(botId))
  }

  async colleagues(): Promise<ColleagueProfile[]> {
    return [...(await this.kv.list<ColleagueProfile>({ prefix: 'colleague:' })).values()]
  }

  async saveColleague(profile: ColleagueProfile): Promise<void> {
    await this.kv.put(KEY.colleague(profile.botId), profile)
  }

  /** Forgets a colleague and takes it out of every call it hasn't joined yet. */
  async removeColleague(botId: string): Promise<void> {
    await this.kv.delete(KEY.colleague(botId))
    for (const meeting of await this.meetings()) {
      const attendance = meeting.colleagues.find((entry) => entry.botId === botId)
      if (attendance && (attendance.state === 'scheduled' || attendance.state === 'joining')) {
        await this.cancelAttendance(meeting, attendance, 'The colleague was removed.')
        await this.saveMeeting(meeting)
      }
    }
  }

  // ---- meetings ----------------------------------------------------------------------------

  meeting(id: string): Promise<Meeting | undefined> {
    return this.kv.get<Meeting>(KEY.meeting(id))
  }

  async meetings(): Promise<Meeting[]> {
    return [...(await this.kv.list<Meeting>({ prefix: 'meeting:' })).values()].sort(
      (a, b) => b.start - a.start
    )
  }

  async detail(id: string): Promise<MeetingDetail | undefined> {
    const meeting = await this.meeting(id)
    if (!meeting) {
      return undefined
    }
    const briefs = [
      ...(await this.kv.list<{ text: string }>({ prefix: `voice-brief:${id}:` })).entries()
    ]
      .filter(([, brief]) => typeof brief?.text === 'string' && brief.text.trim())
      .map(([key, brief]) => ({ botId: key.slice(`voice-brief:${id}:`.length), text: brief.text }))
    const noticed = await this.kv.get<Noticed & { running?: number }>(KEY.noticed(id))
    return {
      ...meeting,
      transcript: await this.transcript(id),
      briefs,
      ...(noticed?.at ? { noticed: withoutRunning(noticed) } : {})
    }
  }

  async transcript(id: string): Promise<TranscriptLine[]> {
    return [...(await this.kv.list<TranscriptLine>({ prefix: `line:${id}:` })).values()]
  }

  private async saveMeeting(meeting: Meeting): Promise<void> {
    meeting.state = overallState(meeting)
    meeting.updatedAt = this.deps.now()
    await this.kv.put(KEY.meeting(meeting.id), meeting)
    this.deps.broadcast(meeting.id, { type: 'meeting', meeting })
  }

  /** Sends colleagues to a call now (or at `start`), from a link the owner pasted. */
  async join(input: {
    link: MeetingLink
    botIds: string[]
    title?: string
    start?: number
  }): Promise<Meeting> {
    const now = this.deps.now()
    const meeting = this.newMeeting({
      link: input.link,
      title: input.title?.trim() || defaultTitle(input.link),
      start: input.start ?? now,
      source: 'link',
      botIds: await this.knownBots(input.botIds)
    })
    if (meeting.colleagues.length === 0) {
      throw Object.assign(new Error('no_colleagues'), { status: 400 })
    }
    await this.saveMeeting(meeting)
    await this.book(meeting)
    return meeting
  }

  private async knownBots(botIds: string[]): Promise<string[]> {
    const known: string[] = []
    for (const botId of new Set(botIds)) {
      if (await this.colleague(botId)) {
        known.push(botId)
      }
    }
    return known
  }

  private newMeeting(input: {
    link: MeetingLink
    title: string
    start: number
    durationMs?: number
    source: Meeting['source']
    botIds: string[]
    invite?: Meeting['invite']
    organizer?: Meeting['organizer']
    attendees?: Meeting['attendees']
    needsApproval?: string
  }): Meeting {
    const now = this.deps.now()
    return {
      id: this.deps.randomId(),
      title: input.title,
      platform: input.link.platform,
      url: input.link.url,
      key: meetingKey(input.link),
      start: input.start,
      ...(input.durationMs ? { durationMs: input.durationMs } : {}),
      source: input.source,
      ...(input.invite ? { invite: input.invite } : {}),
      ...(input.organizer ? { organizer: input.organizer } : {}),
      attendees: input.attendees ?? [],
      colleagues: input.botIds.map((botId, index) => ({
        botId,
        state: 'scheduled' as const,
        primary: index === 0,
        attempts: 0
      })),
      state: input.needsApproval ? 'needs_approval' : 'scheduled',
      ...(input.needsApproval ? { problem: input.needsApproval } : {}),
      people: [],
      notesAttempts: 0,
      transcriptLines: 0,
      createdAt: now,
      updatedAt: now
    }
  }

  /** Asks Recall for a bot for each colleague still without one, when the call is near enough. */
  private async book(meeting: Meeting): Promise<boolean> {
    const recall = this.deps.recall
    const now = this.deps.now()
    if (!recall || meeting.state === 'needs_approval' || meeting.start - now > BOOKING_HORIZON_MS) {
      return false
    }
    let changed = false
    for (const attendance of meeting.colleagues) {
      if (
        attendance.recallBotId ||
        attendance.state !== 'scheduled' ||
        attendance.attempts >= MAX_BOT_ATTEMPTS
      ) {
        continue
      }
      const colleague = await this.colleague(attendance.botId)
      if (!colleague) {
        attendance.state = 'cancelled'
        attendance.detail = 'The colleague was removed.'
        changed = true
        continue
      }
      attendance.attempts++
      changed = true
      try {
        const bot = await recall.createBot(
          await this.botRequest(meeting, attendance, colleague),
          now
        )
        attendance.recallBotId = bot.id
        attendance.detail = undefined
      } catch (error) {
        const retryable = error instanceof RecallError ? error.retryable : true
        if (!retryable || attendance.attempts >= MAX_BOT_ATTEMPTS) {
          attendance.state = 'failed'
          attendance.detail =
            'The meeting service could not send this colleague. Try again from the app.'
        } else {
          attendance.detail = 'Waiting for the meeting service; trying again shortly.'
        }
        console.error(
          '[meetings] create bot failed',
          meeting.id,
          error instanceof Error ? error.message : error
        )
      }
    }
    if (changed) {
      await this.saveMeeting(meeting)
    }
    return changed
  }

  private async botRequest(
    meeting: Meeting,
    attendance: Attendance,
    colleague: ColleagueProfile
  ): Promise<BotRequest> {
    const settings = await this.settings()
    const owner = settings?.ownerName?.trim() || 'my owner'
    const name = colleague.name.trim() || 'Colleague'
    const joinAt = Math.max(meeting.start - JOIN_EARLY_MS, this.deps.now())
    const still = (await this.deps.still?.(colleague.botId)) ?? null
    return {
      meetingUrl: meeting.url,
      platform: meeting.platform,
      botName: colleague.role.trim() ? `${name} · ${colleague.role.trim()}` : name,
      ...(still ? { still } : {}),
      joinAt,
      tileUrl: await this.deps.tileUrl(meeting.id, colleague.botId, joinAt + 12 * 3600_000),
      realtimeUrl: await this.deps.realtimeUrl(meeting.id),
      joinMessage:
        colleague.joinMessage?.trim() ||
        `Hi, I'm ${name}, ${owner}'s ${this.deps.productName} colleague. I'm taking notes for the team. ` +
          `Anyone can type "${name}, leave" here to remove me.`,
      language: colleague.language,
      transcribe: attendance.primary,
      metadata: { account: this.deps.account, meeting: meeting.id, colleague: colleague.botId }
    }
  }

  private async cancelAttendance(
    meeting: Meeting,
    attendance: Attendance,
    detail: string
  ): Promise<void> {
    if (attendance.recallBotId && this.deps.recall) {
      try {
        if (attendance.state === 'scheduled') {
          await this.deps.recall.deleteScheduledBot(attendance.recallBotId)
        } else {
          await this.deps.recall.leaveCall(attendance.recallBotId)
        }
      } catch (error) {
        console.error(
          '[meetings] cancel bot failed',
          meeting.id,
          error instanceof Error ? error.message : error
        )
      }
    }
    attendance.state =
      attendance.state === 'in_call' || attendance.state === 'waiting_room' ? 'left' : 'cancelled'
    attendance.detail = detail
  }

  /** Takes one colleague, or all of them, out of a call. */
  async leave(meetingId: string, botId?: string): Promise<Meeting | undefined> {
    const meeting = await this.meeting(meetingId)
    if (!meeting) {
      return undefined
    }
    for (const attendance of meeting.colleagues) {
      if ((!botId || attendance.botId === botId) && isActive(attendance.state)) {
        await this.cancelAttendance(meeting, attendance, 'Removed from the app.')
      }
    }
    await this.saveMeeting(meeting)
    return meeting
  }

  /** The owner says a name in the call is them, or isn't; remembered for later calls too. */
  async claimOwner(
    meetingId: string,
    speaker: string,
    mine: boolean
  ): Promise<Meeting | undefined> {
    const meeting = await this.meeting(meetingId)
    if (!meeting) {
      return undefined
    }
    const name = speaker.trim().slice(0, 120)
    const others = (names: string[] | undefined) => (names ?? []).filter((entry) => entry !== name)
    meeting.ownerSpeakers = mine
      ? [...others(meeting.ownerSpeakers), name]
      : others(meeting.ownerSpeakers)
    const settings = await this.settings()
    if (settings) {
      const remembered = others(settings.ownerCallNames)
      settings.ownerCallNames = (mine ? [name, ...remembered] : remembered).slice(0, MAX_CALL_NAMES)
      await this.saveSettings(settings)
    }
    await this.saveMeeting(meeting)
    return meeting
  }

  /** The owner said yes to an invite from someone else. */
  async approve(meetingId: string): Promise<Meeting | undefined> {
    const meeting = await this.meeting(meetingId)
    if (!meeting || meeting.state !== 'needs_approval') {
      return meeting
    }
    meeting.state = 'scheduled'
    meeting.problem = undefined
    if (meeting.invite) {
      const series = await this.kv.get<Series>(KEY.series(meeting.invite.uid))
      if (series && !series.approved) {
        series.approved = true
        await this.kv.put(KEY.series(series.uid), series)
      }
    }
    await this.saveMeeting(meeting)
    await this.book(meeting)
    if (meeting.invite) {
      // Approving one date of a repeating invite approves the others already waiting.
      for (const id of (
        await this.kv.list<string>({ prefix: `invite:${meeting.invite.uid}:` })
      ).values()) {
        const sibling = id === meeting.id ? undefined : await this.meeting(id)
        if (sibling?.state === 'needs_approval') {
          sibling.state = 'scheduled'
          sibling.problem = undefined
          await this.saveMeeting(sibling)
          await this.book(sibling)
        }
      }
    }
    return meeting
  }

  async decline(meetingId: string): Promise<Meeting | undefined> {
    const meeting = await this.meeting(meetingId)
    if (!meeting) {
      return undefined
    }
    for (const attendance of meeting.colleagues) {
      if (isActive(attendance.state)) {
        await this.cancelAttendance(meeting, attendance, 'Declined.')
      }
    }
    meeting.problem = 'Declined.'
    if (meeting.invite) {
      await this.kv.delete(KEY.series(meeting.invite.uid))
    }
    await this.saveMeeting(meeting)
    return meeting
  }

  /** Deletes a meeting, its transcript and notes here and at Recall. */
  async remove(meetingId: string): Promise<boolean> {
    const meeting = await this.meeting(meetingId)
    if (!meeting) {
      return false
    }
    for (const attendance of meeting.colleagues) {
      if (isActive(attendance.state)) {
        await this.cancelAttendance(meeting, attendance, 'Deleted.')
      }
      if (attendance.recallBotId && this.deps.recall && !isActive(attendance.state)) {
        await this.deps.recall.deleteMedia(attendance.recallBotId).catch(() => undefined)
      }
    }
    for (const prefix of meetingPrefixes(meetingId)) {
      for (const key of (await this.kv.list({ prefix })).keys()) {
        await this.kv.delete(key)
      }
    }
    await this.kv.delete(KEY.noticed(meetingId))
    await this.kv.delete(KEY.followUp(meetingId))
    if (meeting.invite) {
      await this.kv.delete(KEY.byInvite(meeting.invite.uid, meeting.invite.occurrence))
    }
    await this.kv.delete(KEY.meeting(meetingId))
    return true
  }

  /** Deletes every meeting, schedule and transcript of this account; colleagues and settings stay. */
  async removeAll(): Promise<number> {
    const meetings = await this.meetings()
    for (const meeting of meetings) {
      await this.remove(meeting.id)
    }
    for (const prefix of [
      'series:',
      'invite:',
      'line:',
      'voice-',
      'noticed:',
      'follow-up:',
      'stage:',
      'stage-log:',
      'demo-running:',
      'browser-page:',
      'rehearse:'
    ]) {
      for (const key of (await this.kv.list({ prefix })).keys()) {
        await this.kv.delete(key)
      }
    }
    const settings = await this.settings()
    if (settings?.ownerCallNames) {
      const { ownerCallNames: _names, ...rest } = settings
      await this.saveSettings(rest)
    }
    return meetings.length
  }

  // ---- around the call ---------------------------------------------------------------------

  /** Reads the running call again once enough was said, and shares what it noticed. */
  private async maybeNotice(meeting: Meeting): Promise<void> {
    const write = this.deps.notice
    if (!write || meeting.state !== 'in_call') {
      return
    }
    const now = this.deps.now()
    const record = await this.kv.get<Noticed & { running?: number }>(KEY.noticed(meeting.id))
    if (!noticeDue(record, meeting.transcriptLines, now)) {
      return
    }
    await this.kv.put(KEY.noticed(meeting.id), {
      ...(record ?? { decisions: [], actionItems: [], openQuestions: [], lines: 0, at: 0 }),
      running: now
    })
    const primary = meeting.colleagues.find((entry) => entry.primary) ?? meeting.colleagues[0]
    const colleague = primary ? await this.colleague(primary.botId) : undefined
    const settings = await this.settings()
    const lines = meeting.transcriptLines
    const work = (async () => {
      try {
        const listed = await write({
          colleagueName: colleague?.name ?? 'the colleague',
          ownerName: settings?.ownerName || 'the owner',
          title: meeting.title,
          transcript: transcriptText(await this.transcript(meeting.id)),
          previous: record?.at ? record : null
        })
        const noticed: Noticed = { ...listed, lines, at: this.deps.now() }
        if (await this.meeting(meeting.id)) {
          await this.kv.put(KEY.noticed(meeting.id), noticed)
          this.deps.broadcast(meeting.id, { type: 'noticed', noticed })
        }
      } catch (error) {
        console.error('[meetings] notice failed', error instanceof Error ? error.message : error)
        if (record) {
          await this.kv.put(KEY.noticed(meeting.id), withoutRunning(record))
        } else {
          await this.kv.delete(KEY.noticed(meeting.id))
        }
      }
    })()
    if (this.deps.background) {
      this.deps.background(work)
    } else {
      await work
    }
  }

  /** A follow-up email from the notes for the owner to edit and send; kept until asked again. */
  async followUpDraft(
    meetingId: string,
    fresh: boolean,
    when: string
  ): Promise<{ ok: true; value: FollowUpDraft } | { ok: false; status: number; error: string }> {
    const meeting = await this.meeting(meetingId)
    if (!meeting) {
      return { ok: false, status: 404, error: 'not_found' }
    }
    if (!meeting.notes) {
      return { ok: false, status: 409, error: 'no_notes_yet' }
    }
    if (!fresh) {
      const kept = await this.kv.get<FollowUpDraft>(KEY.followUp(meetingId))
      if (kept) {
        return { ok: true, value: kept }
      }
    }
    if (!this.deps.followUp) {
      return { ok: false, status: 503, error: 'not_configured' }
    }
    const settings = await this.settings()
    const own = new Set((settings?.ownerEmails ?? []).map((email) => email.toLowerCase()))
    const addresses = new Set(
      (await this.colleagues()).map((colleague) => colleague.address.toLowerCase())
    )
    const to = [
      ...new Set(
        [...(meeting.organizer ? [meeting.organizer] : []), ...meeting.attendees]
          .map((person) => person.email.toLowerCase())
          .filter((email) => email && !own.has(email) && !addresses.has(email))
      )
    ]
    const written = await this.deps.followUp({
      ownerName: settings?.ownerName || 'me',
      title: meeting.title,
      when,
      people: meeting.people,
      notes: meeting.notes
    })
    const draft: FollowUpDraft = { ...written, to, at: this.deps.now() }
    await this.kv.put(KEY.followUp(meetingId), draft)
    return { ok: true, value: draft }
  }

  // ---- invites -----------------------------------------------------------------------------

  /** An email arrived at a colleague's address. */
  async invite(botId: string, mail: InviteMail, senderVerified: boolean): Promise<InviteOutcome> {
    const colleague = await this.colleague(botId)
    if (!colleague) {
      return { kind: 'ignored', reason: 'unknown_colleague' }
    }
    const settings = await this.settings()
    const trusted = senderVerified && this.isTrusted(mail.from, colleague, settings)
    const events = mail.calendar?.events.filter((event) => !event.allDay) ?? []
    if (events.length === 0) {
      if (!mail.link) {
        return { kind: 'ignored', reason: 'no_meeting' }
      }
      const meeting = this.newMeeting({
        link: mail.link,
        title: mail.subject.replace(/^(fwd?|fw):\s*/i, '').trim() || defaultTitle(mail.link),
        start: this.deps.now(),
        source: 'invite',
        botIds: [botId],
        ...(trusted ? {} : { needsApproval: approvalReason(mail.from) })
      })
      await this.saveMeeting(meeting)
      await this.book(meeting)
      return { kind: trusted ? 'scheduled' : 'needs_approval', meetingIds: [meeting.id] }
    }
    const touched: string[] = []
    let kind: Exclude<InviteOutcome['kind'], 'ignored'> = 'scheduled'
    for (const event of events.sort(
      (a, b) => (a.recurrenceId ? 1 : 0) - (b.recurrenceId ? 1 : 0)
    )) {
      const outcome = await this.applyEvent(botId, event, mail.from, trusted)
      touched.push(...outcome.meetingIds)
      kind = outcome.kind
    }
    if (touched.length === 0 && events.every((event) => !event.link)) {
      return { kind: 'ignored', reason: 'no_meeting_link' }
    }
    return { kind, meetingIds: [...new Set(touched)] }
  }

  private isTrusted(
    from: string,
    colleague: ColleagueProfile,
    settings: AccountSettings | undefined
  ): boolean {
    const own = new Set((settings?.ownerEmails ?? []).map((email) => email.toLowerCase()))
    if (own.has(from)) {
      return true
    }
    if (colleague.invitePolicy === 'anyone') {
      return true
    }
    if (colleague.invitePolicy === 'my_domain') {
      const domain = from.split('@')[1] ?? ''
      return (
        !PUBLIC_MAIL_DOMAINS.has(domain) && [...own].some((email) => email.endsWith(`@${domain}`))
      )
    }
    return false
  }

  private async applyEvent(
    botId: string,
    event: InviteEvent,
    from: string,
    trusted: boolean
  ): Promise<{ kind: Exclude<InviteOutcome['kind'], 'ignored'>; meetingIds: string[] }> {
    const seriesKey = KEY.series(event.uid)
    const series = await this.kv.get<Series>(seriesKey)
    if (event.recurrenceId !== undefined && series) {
      // One date of a repeating meeting changed or was cancelled.
      series.overrides[String(event.recurrenceId)] = event
      await this.kv.put(seriesKey, series)
      return this.applyOccurrence(series.botIds, event, event.recurrenceId, from, series.approved)
    }
    if (event.recurrence) {
      if (event.cancelled) {
        await this.kv.delete(seriesKey)
        return this.cancelInvite(event.uid, undefined)
      }
      const next: Series = {
        uid: event.uid,
        event,
        botIds: [...new Set([...(series?.botIds ?? []), botId])],
        from,
        approved: series?.approved || trusted,
        overrides: series?.overrides ?? {},
        createdAt: series?.createdAt ?? this.deps.now()
      }
      await this.kv.put(seriesKey, next)
      return this.expandSeries(next)
    }
    // A one-off meeting is one occurrence, whatever time it moves to.
    return this.applyOccurrence(
      [...new Set([...(await this.existingBots(event.uid, SINGLE)), botId])],
      event,
      SINGLE,
      from,
      trusted
    )
  }

  private async existingBots(uid: string, occurrence: number): Promise<string[]> {
    const id = await this.kv.get<string>(KEY.byInvite(uid, occurrence))
    const meeting = id ? await this.meeting(id) : undefined
    return meeting?.colleagues.map((entry) => entry.botId) ?? []
  }

  /** Creates or updates the meeting for one occurrence of an invite. */
  private async applyOccurrence(
    botIds: string[],
    event: InviteEvent,
    occurrence: number,
    from: string,
    trusted: boolean
  ): Promise<{ kind: Exclude<InviteOutcome['kind'], 'ignored'>; meetingIds: string[] }> {
    const existingId = await this.kv.get<string>(KEY.byInvite(event.uid, occurrence))
    const existing = existingId ? await this.meeting(existingId) : undefined
    if (event.cancelled) {
      return existing
        ? this.cancelInvite(event.uid, occurrence)
        : { kind: 'cancelled', meetingIds: [] }
    }
    if (!event.link) {
      return { kind: 'needs_approval', meetingIds: [] }
    }
    if (existing && existing.invite && existing.invite.sequence > event.sequence) {
      return { kind: 'updated', meetingIds: [existing.id] }
    }
    if (existing && isOver(existing.state)) {
      return { kind: 'updated', meetingIds: [existing.id] }
    }
    if (existing) {
      const linkChanged = meetingKey(event.link) !== existing.key
      const moved = existing.start !== event.start
      existing.title = event.summary
      existing.start = event.start
      existing.durationMs = event.durationMs
      existing.invite = { uid: event.uid, sequence: event.sequence, occurrence, from }
      existing.attendees = event.attendees
      existing.organizer = event.organizer
      if (linkChanged) {
        for (const attendance of existing.colleagues) {
          if (attendance.state === 'scheduled' && attendance.recallBotId) {
            await this.cancelAttendance(existing, attendance, 'The meeting link changed.')
            Object.assign(attendance, {
              state: 'scheduled',
              recallBotId: undefined,
              attempts: 0,
              detail: undefined
            })
          }
        }
        existing.url = event.link.url
        existing.platform = event.link.platform
        existing.key = meetingKey(event.link)
      } else if (moved && this.deps.recall) {
        for (const attendance of existing.colleagues) {
          if (attendance.state === 'scheduled' && attendance.recallBotId) {
            await this.deps.recall
              .rescheduleBot(
                attendance.recallBotId,
                Math.max(event.start - JOIN_EARLY_MS, this.deps.now())
              )
              .catch((error) =>
                console.error(
                  '[meetings] reschedule failed',
                  error instanceof Error ? error.message : error
                )
              )
          }
        }
      }
      for (const botId of botIds) {
        if (!existing.colleagues.some((entry) => entry.botId === botId)) {
          existing.colleagues.push({
            botId,
            state: 'scheduled',
            primary: existing.colleagues.length === 0,
            attempts: 0
          })
        }
      }
      await this.saveMeeting(existing)
      await this.book(existing)
      return { kind: 'updated', meetingIds: [existing.id] }
    }
    const meeting = this.newMeeting({
      link: event.link,
      title: event.summary,
      start: event.start,
      durationMs: event.durationMs,
      source: 'invite',
      botIds,
      invite: { uid: event.uid, sequence: event.sequence, occurrence, from },
      ...(event.organizer ? { organizer: event.organizer } : {}),
      attendees: event.attendees,
      ...(trusted ? {} : { needsApproval: approvalReason(from) })
    })
    await this.kv.put(KEY.byInvite(event.uid, occurrence), meeting.id)
    await this.saveMeeting(meeting)
    await this.book(meeting)
    return { kind: trusted ? 'scheduled' : 'needs_approval', meetingIds: [meeting.id] }
  }

  /** Cancels one occurrence, or every upcoming one when `occurrence` is absent. */
  private async cancelInvite(
    uid: string,
    occurrence: number | undefined
  ): Promise<{ kind: 'cancelled'; meetingIds: string[] }> {
    const ids: string[] = []
    for (const [key, id] of await this.kv.list<string>({ prefix: `invite:${uid}:` })) {
      if (occurrence !== undefined && key !== KEY.byInvite(uid, occurrence)) {
        continue
      }
      const meeting = await this.meeting(id)
      if (!meeting || isOver(meeting.state) || meeting.state === 'in_call') {
        continue
      }
      for (const attendance of meeting.colleagues) {
        if (isActive(attendance.state)) {
          await this.cancelAttendance(meeting, attendance, 'The organizer cancelled the meeting.')
        }
      }
      meeting.problem = 'The organizer cancelled the meeting.'
      await this.saveMeeting(meeting)
      ids.push(id)
    }
    return { kind: 'cancelled', meetingIds: ids }
  }

  /** Turns a repeating invite's next week of dates into meetings. */
  private async expandSeries(
    series: Series
  ): Promise<{ kind: 'scheduled' | 'updated' | 'needs_approval'; meetingIds: string[] }> {
    const now = this.deps.now()
    const ids: string[] = []
    for (const start of occurrences(
      series.event,
      now - series.event.durationMs,
      now + BOOKING_HORIZON_MS
    )) {
      const override = series.overrides[String(start)]
      const event: InviteEvent = override ?? { ...series.event, start, recurrence: undefined }
      const outcome = await this.applyOccurrence(
        series.botIds,
        event,
        start,
        series.from,
        series.approved
      )
      ids.push(...outcome.meetingIds)
    }
    return { kind: series.approved ? 'scheduled' : 'needs_approval', meetingIds: ids }
  }

  // ---- what Recall reports -----------------------------------------------------------------

  /** A bot status webhook (bot.joining_call, bot.in_call_recording, bot.done, ...). */
  async botStatus(input: {
    meetingId: string
    recallBotId: string
    code: string
    subCode?: string | null
  }): Promise<void> {
    const meeting = await this.meeting(input.meetingId)
    const attendance = meeting?.colleagues.find((entry) => entry.recallBotId === input.recallBotId)
    if (!meeting || !attendance) {
      return
    }
    const now = this.deps.now()
    const next = statusToState(input.code)
    if (!next || (isFinal(attendance.state) && next !== 'failed')) {
      return
    }
    if (next === 'in_call' && attendance.joinedAt === undefined) {
      attendance.joinedAt = now
      void this.deps.voice?.joined(meeting.id, attendance.botId).catch(() => undefined)
    }
    if (next === 'left' || next === 'failed') {
      attendance.leftAt ??= now
      if (next === 'failed' || input.code === 'call_ended') {
        attendance.detail = failureText(input.code, input.subCode) ?? attendance.detail
      }
      if (attendance.joinedAt === undefined && next === 'left') {
        attendance.detail =
          failureText(input.code, input.subCode) ?? 'It could not get into the call.'
      }
    } else {
      attendance.detail = next === 'waiting_room' ? 'Waiting for the host to let it in.' : undefined
    }
    attendance.state = next === 'left' && attendance.joinedAt === undefined ? 'failed' : next
    if (attendance.primary && isFinal(attendance.state)) {
      // Another colleague still in the call takes over the transcript.
      const heir = meeting.colleagues.find((entry) => !isFinal(entry.state) && entry !== attendance)
      if (heir && attendance.joinedAt === undefined) {
        attendance.primary = false
        heir.primary = true
      }
    }
    if (
      meeting.colleagues.every((entry) => isFinal(entry.state)) &&
      meeting.endedAt === undefined
    ) {
      meeting.endedAt = now
    }
    await this.saveMeeting(meeting)
  }

  /** A real-time event for a meeting: a transcript line, a word in progress, someone speaking. */
  async realtime(
    meetingId: string,
    event: RecallTranscriptEvent & { data?: { data?: Record<string, unknown> } }
  ): Promise<void> {
    const meeting = await this.meeting(meetingId)
    if (!meeting) {
      return
    }
    const fromBot = event.data?.bot?.id
    const primary = meeting.colleagues.find((entry) => entry.primary)
    if (
      fromBot &&
      primary?.recallBotId &&
      fromBot !== primary.recallBotId &&
      event.event.startsWith('transcript.')
    ) {
      return
    }
    const participant = (event.data?.data as { participant?: { name?: string | null } } | undefined)
      ?.participant
    const speaker = participant?.name?.trim() || 'Someone'
    switch (event.event) {
      case 'transcript.data': {
        const utterance = utteranceOf(event)
        if (!utterance) {
          return
        }
        const lastSeq = meeting.transcriptLines - 1
        const last =
          lastSeq >= 0 ? await this.kv.get<TranscriptLine>(KEY.line(meetingId, lastSeq)) : undefined
        const merged = mergeInto(last, utterance)
        const seq = merged.replace ? lastSeq : meeting.transcriptLines
        const line: TranscriptLine = { seq, ...merged.line }
        await this.kv.put(KEY.line(meetingId, seq), line)
        if (!merged.replace) {
          meeting.transcriptLines++
          await this.kv.put(KEY.meeting(meetingId), meeting)
          await this.maybeNotice(meeting)
        }
        this.deps.broadcast(meetingId, { type: 'line', line, replace: merged.replace })
        if (this.deps.voice && !(await this.isColleagueName(meeting, utterance.speaker))) {
          await this.deps.voice.heard(meetingId, utterance.speaker, utterance.text)
        }
        return
      }
      case 'transcript.partial_data': {
        const utterance = utteranceOf(event)
        if (utterance) {
          this.deps.broadcast(meetingId, { type: 'partial', speaker, text: utterance.text })
          if (this.deps.voice && !(await this.isColleagueName(meeting, speaker))) {
            this.deps.voice.partial(meetingId, speaker, utterance.text)
          }
        }
        return
      }
      case 'participant_events.speech_on':
      case 'participant_events.speech_off':
        this.deps.broadcast(meetingId, {
          type: 'speaking',
          speaker,
          speaking: event.event === 'participant_events.speech_on'
        })
        return
      case 'participant_events.join': {
        if (
          speaker !== 'Someone' &&
          !meeting.people.includes(speaker) &&
          !(await this.isColleagueName(meeting, speaker))
        ) {
          meeting.people.push(speaker)
          await this.kv.put(KEY.meeting(meetingId), meeting)
          this.deps.broadcast(meetingId, { type: 'people', people: meeting.people })
        }
        return
      }
      case 'participant_events.chat_message': {
        const text = String(
          (event.data?.data as { data?: { text?: string } } | undefined)?.data?.text ?? ''
        )
        await this.chatCommand(meeting, text)
        return
      }
    }
  }

  /** What a colleague said out loud, kept in the transcript so the notes and the app include it. */
  async addSpokenLine(meetingId: string, botId: string, name: string, text: string): Promise<void> {
    const meeting = await this.meeting(meetingId)
    if (!meeting || !text.trim()) {
      return
    }
    const lastSeq = meeting.transcriptLines - 1
    const last =
      lastSeq >= 0 ? await this.kv.get<TranscriptLine>(KEY.line(meetingId, lastSeq)) : undefined
    const at = last?.end ?? 0
    const line: TranscriptLine = {
      seq: meeting.transcriptLines,
      speaker: name,
      speakerId: `colleague:${botId}`,
      start: at,
      end: at,
      text: text.trim()
    }
    await this.kv.put(KEY.line(meetingId, line.seq), line)
    meeting.transcriptLines++
    await this.kv.put(KEY.meeting(meetingId), meeting)
    this.deps.broadcast(meetingId, { type: 'line', line, replace: false })
  }

  private async isColleagueName(meeting: Meeting, name: string): Promise<boolean> {
    for (const attendance of meeting.colleagues) {
      const colleague = await this.colleague(attendance.botId)
      if (colleague && name.toLowerCase().startsWith(colleague.name.toLowerCase())) {
        return true
      }
    }
    return false
  }

  /** "Nova, leave" in the meeting chat removes that colleague; "everyone leave" removes all. */
  private async chatCommand(meeting: Meeting, text: string): Promise<void> {
    const said = text.trim().toLowerCase()
    if (!/\bleave\b/.test(said) || said.length > 80) {
      return
    }
    let changed = false
    for (const attendance of meeting.colleagues) {
      const colleague = await this.colleague(attendance.botId)
      const name = colleague?.name.toLowerCase().trim()
      const addressed = (name && said.startsWith(name)) || /^(bots?|everyone|all)[,:]?\s/.test(said)
      if (addressed && isActive(attendance.state)) {
        await this.cancelAttendance(meeting, attendance, 'Asked to leave in the meeting chat.')
        changed = true
      }
    }
    if (changed) {
      await this.saveMeeting(meeting)
    }
  }

  // ---- the schedule ------------------------------------------------------------------------

  /** Books bots coming into range, writes notes for ended calls. Returns when to run next. */
  async tick(): Promise<number> {
    const now = this.deps.now()
    for (const series of (await this.kv.list<Series>({ prefix: 'series:' })).values()) {
      if (series.event.recurrence?.until !== undefined && series.event.recurrence.until < now) {
        await this.kv.delete(KEY.series(series.uid))
        continue
      }
      await this.expandSeries(series)
    }
    let next = now + 6 * 3600_000
    for (const meeting of await this.meetings()) {
      if (meeting.state === 'scheduled') {
        const waiting = meeting.colleagues.some(
          (entry) =>
            entry.state === 'scheduled' && !entry.recallBotId && entry.attempts < MAX_BOT_ATTEMPTS
        )
        if (waiting) {
          if (meeting.start - now <= BOOKING_HORIZON_MS) {
            await this.book(meeting)
            next = Math.min(next, now + 60_000 * Math.max(1, meeting.colleagues[0]?.attempts ?? 1))
          } else {
            next = Math.min(next, meeting.start - BOOKING_HORIZON_MS)
          }
        }
      }
      if (meeting.state === 'writing_notes') {
        await this.writeNotes(meeting)
        if (meeting.state === 'writing_notes') {
          next = Math.min(next, now + 2 * 60_000 * meeting.notesAttempts)
        }
      }
      if (
        meeting.state === 'in_call' ||
        meeting.state === 'joining' ||
        meeting.state === 'waiting_room'
      ) {
        // A call that never reported its end is closed once it has run far past its slot.
        const deadline = meeting.start + Math.max(meeting.durationMs ?? 0, 3600_000) + 6 * 3600_000
        if (now > deadline) {
          for (const attendance of meeting.colleagues) {
            if (isActive(attendance.state)) {
              attendance.state = attendance.joinedAt ? 'left' : 'failed'
              attendance.detail ??= 'The meeting service stopped reporting on this call.'
            }
          }
          meeting.endedAt ??= now
          await this.saveMeeting(meeting)
        } else {
          next = Math.min(next, deadline)
        }
      }
    }
    return Math.max(next, now + 30_000)
  }

  private async writeNotes(meeting: Meeting): Promise<void> {
    const primary = meeting.colleagues.find((entry) => entry.primary) ?? meeting.colleagues[0]
    const colleague = primary ? await this.colleague(primary.botId) : undefined
    const settings = await this.settings()
    if (!this.deps.notes || !colleague) {
      meeting.notesAttempts = MAX_NOTES_ATTEMPTS
      meeting.problem = 'Notes are not set up on this server.'
      await this.saveMeeting(meeting)
      return
    }
    meeting.notesAttempts++
    try {
      meeting.notes = await this.deps.notes({
        colleague: { name: colleague.name, role: colleague.role, soul: colleague.soul },
        ownerName: settings?.ownerName || 'the owner',
        title: meeting.title,
        startedAt: primary?.joinedAt ?? meeting.start,
        attendees: meeting.people,
        transcript: transcriptText(await this.transcript(meeting.id))
      })
      meeting.problem = undefined
      // The transcript is ours now; Recall's copy goes.
      for (const attendance of meeting.colleagues) {
        if (attendance.recallBotId && this.deps.recall) {
          await this.deps.recall.deleteMedia(attendance.recallBotId).catch(() => undefined)
        }
      }
    } catch (error) {
      console.error(
        '[meetings] notes failed',
        meeting.id,
        error instanceof Error ? error.message : error
      )
      if (meeting.notesAttempts >= MAX_NOTES_ATTEMPTS) {
        meeting.problem = 'The notes could not be written. The transcript is saved.'
      }
    }
    await this.saveMeeting(meeting)
  }
}

function withoutRunning(record: Noticed & { running?: number }): Noticed {
  const { running: _running, ...noticed } = record
  return noticed
}

function defaultTitle(link: MeetingLink): string {
  return {
    zoom: 'Zoom meeting',
    google_meet: 'Google Meet call',
    microsoft_teams: 'Teams meeting'
  }[link.platform]
}

function approvalReason(from: string): string {
  return `Invited by ${from || 'someone you have not approved'}. Approve to send your colleague.`
}

function isActive(state: AttendanceState): boolean {
  return (
    state === 'scheduled' || state === 'joining' || state === 'waiting_room' || state === 'in_call'
  )
}

function isFinal(state: AttendanceState): boolean {
  return !isActive(state)
}

function isOver(state: MeetingState): boolean {
  return (
    state === 'ready' || state === 'writing_notes' || state === 'failed' || state === 'cancelled'
  )
}

function statusToState(code: string): AttendanceState | null {
  switch (code) {
    case 'joining_call':
      return 'joining'
    case 'in_waiting_room':
      return 'waiting_room'
    case 'in_call_not_recording':
    case 'recording_permission_allowed':
    case 'in_call_recording':
      return 'in_call'
    case 'call_ended':
    case 'done':
      return 'left'
    case 'fatal':
    case 'recording_permission_denied':
      return 'failed'
    default:
      return null
  }
}

function failureText(code: string, subCode?: string | null): string | undefined {
  const sub = subCode ?? ''
  if (sub.includes('waiting_room_timeout')) {
    return 'Nobody let it in from the waiting room.'
  }
  if (sub.includes('denied') || code === 'recording_permission_denied') {
    return 'The host did not allow it to take notes.'
  }
  if (sub.includes('meeting_not_found') || sub.includes('invalid_meeting')) {
    return 'The meeting link did not work.'
  }
  if (sub.includes('sign_in') || sub.includes('authorized') || sub.includes('obf')) {
    return 'This call only lets in signed-in people. For Zoom, join first so your colleague can follow you in.'
  }
  if (sub.includes('removed') || sub.includes('kicked')) {
    return 'Someone removed it from the call.'
  }
  if (code === 'fatal') {
    return 'It could not join this call.'
  }
  return undefined
}

/** The meeting's state, read from its colleagues'. */
export function overallState(meeting: Meeting): MeetingState {
  if (meeting.state === 'needs_approval') {
    return 'needs_approval'
  }
  const states = meeting.colleagues.map((entry) => entry.state)
  if (states.some((state) => state === 'in_call')) {
    return 'in_call'
  }
  if (states.some((state) => state === 'waiting_room')) {
    return 'waiting_room'
  }
  if (states.some((state) => state === 'joining')) {
    return 'joining'
  }
  if (states.some((state) => state === 'scheduled')) {
    return 'scheduled'
  }
  const attended = meeting.colleagues.some((entry) => entry.joinedAt !== undefined)
  if (attended) {
    if (meeting.notes) {
      return 'ready'
    }
    return meeting.notesAttempts >= MAX_NOTES_ATTEMPTS ? 'ready' : 'writing_notes'
  }
  return states.every((state) => state === 'cancelled') ? 'cancelled' : 'failed'
}
