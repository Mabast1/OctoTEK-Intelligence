import type { InviteEvent, Person } from './ics'
import type { MeetingPlatform } from './meeting-links'
import type { Noticed } from './follow-ups'
import type { MeetingNotes } from './notes'
import type { TranscriptLine } from './transcript'

/** Who may bring a colleague to a call by inviting its address. */
export type InvitePolicy = 'me' | 'my_domain' | 'anyone'

/** What the desktop tells the cloud about one colleague. Names and looks come from the app. */
export type ColleagueProfile = {
  botId: string
  name: string
  role: string
  /** Its invite address, given out by the cloud. */
  address: string
  soul: string
  color?: string
  /** Changes when the avatar picture changes, so the tile reloads it. */
  avatarRev?: number
  joinMessage?: string
  language: string
  invitePolicy: InvitePolicy
  /** Its voice in calls; absent picks one from its id. */
  voiceId?: string
  /** 'addressed' answers out loud when spoken to by name; 'off' only listens. Absent is 'addressed'. */
  speaking?: SpeakingMode
  /** Whose questions it answers out loud. Absent is 'owner'. */
  answers?: AnswersMode
  updatedAt: number
}

export type SpeakingMode = 'addressed' | 'off'
export type AnswersMode = 'owner' | 'anyone'

export type AccountSettings = {
  /** The owner's part of every colleague address (nova.<handle>@…). */
  handle: string
  ownerName: string
  /** Invites from these addresses are the owner's own. */
  ownerEmails: string[]
  timeZone: string
  /** Names the owner showed up as in past calls and said "this is me" to, newest first. */
  ownerCallNames?: string[]
}

export type AttendanceState =
  | 'scheduled'
  | 'joining'
  | 'waiting_room'
  | 'in_call'
  | 'left'
  | 'failed'
  | 'cancelled'

/** One colleague's bot in one meeting. */
export type Attendance = {
  botId: string
  recallBotId?: string
  state: AttendanceState
  /** Why it isn't in the call, in words the app can show. */
  detail?: string
  /** It transcribes for the meeting; the others only appear. */
  primary: boolean
  joinedAt?: number
  leftAt?: number
  /** Times a bot was asked for and Recall had no room or failed. */
  attempts: number
}

export type MeetingState =
  | 'needs_approval'
  | 'scheduled'
  | 'joining'
  | 'waiting_room'
  | 'in_call'
  | 'writing_notes'
  | 'ready'
  | 'failed'
  | 'cancelled'

export type Meeting = {
  id: string
  title: string
  platform: MeetingPlatform
  url: string
  /** Same call however its link was written. */
  key: string
  start: number
  durationMs?: number
  source: 'link' | 'invite'
  invite?: { uid: string; sequence: number; occurrence: number; from: string }
  organizer?: Person
  attendees: Person[]
  colleagues: Attendance[]
  state: MeetingState
  /** For needs_approval, failed and cancelled. */
  problem?: string
  /** Names of the people seen in the call. */
  people: string[]
  /** The names in this call the owner said are them. */
  ownerSpeakers?: string[]
  notes?: MeetingNotes
  notesAttempts: number
  transcriptLines: number
  createdAt: number
  updatedAt: number
  endedAt?: number
}

/** A repeating invite: its occurrences become meetings a week ahead. */
export type Series = {
  uid: string
  event: InviteEvent
  botIds: string[]
  from: string
  approved: boolean
  /** Changed dates of single occurrences, keyed by the occurrence they replace. */
  overrides: Record<string, InviteEvent>
  createdAt: number
}

/** What the desktop and the tile hear while a meeting runs. */
export type LiveEvent =
  | { type: 'meeting'; meeting: Meeting }
  | { type: 'line'; line: TranscriptLine; replace: boolean }
  | { type: 'partial'; speaker: string; text: string }
  | { type: 'speaking'; speaker: string; speaking: boolean }
  | { type: 'people'; people: string[] }
  /** A colleague working on an answer, saying one, or done. */
  | { type: 'voice'; botId: string; state: 'thinking' | 'checking' | 'speaking' | 'idle' }
  /** One spoken sentence for that colleague's tile to play (base64 MP3); never sent to the desktop. */
  | { type: 'say'; botId: string; answer: string; seq: number; text: string; audio: string }
  /** Stop talking now: someone else started speaking, or it was told to. */
  | { type: 'hush'; botId: string }
  /** The decisions, actions and questions noticed so far in the running call. */
  | { type: 'noticed'; noticed: Noticed }

export type MeetingDetail = Meeting & {
  transcript: TranscriptLine[]
  /** What each colleague looked up about the call as it joined. */
  briefs: { botId: string; text: string }[]
  noticed?: Noticed
}
