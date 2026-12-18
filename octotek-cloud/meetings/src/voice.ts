// A colleague speaking in a call: it hears its name, waits for the speaker to finish, thinks, and
// answers out loud through its tile, one sentence at a time. Hard rules: it only talks when spoken
// to, one answer at a time, and it stops the moment someone else talks over it.
import { isOwnerSpeaker } from './owner'
import { transcriptText, type TranscriptLine } from './transcript'
import type { Kv } from './kv'
import type { AccountSettings, ColleagueProfile, LiveEvent, Meeting } from './types'
import { addressedTo, callsSomeone, isQuestion, type Addressing } from './voice-addressing'
import type { ReplyWriter, Speaker } from './voice-speech'
import { defaultVoiceFor } from './voices'

export type VoiceDeps = {
  now: () => number
  productName: string
  reply: ReplyWriter | null
  speak: Speaker | null
  meeting: (id: string) => Promise<Meeting | undefined>
  colleague: (botId: string) => Promise<ColleagueProfile | undefined>
  settings: () => Promise<AccountSettings | undefined>
  transcript: (meetingId: string) => Promise<TranscriptLine[]>
  addSpokenLine: (meetingId: string, botId: string, name: string, text: string) => Promise<void>
  leave: (meetingId: string, botId: string) => Promise<void>
  send: (meetingId: string, event: LiveEvent) => void
  /** The owner's computer that has this colleague, to run lookups with its own tools; null when none
   *  is connected. */
  desktop: (botId: string) => DesktopLookup | null
  /** Keeps the object awake for work that outlives the request that started it. */
  keepAlive: (work: Promise<unknown>) => void
  /** Lasting storage: the object can sleep between two lines of a call, which empties its memory. */
  store: Kv
  log: (message: string, detail?: unknown) => void
}

/** How long a speaker must stay quiet before a colleague answers them. The transcript only
 *  arrives once the speech service heard them stop, so this is on top of that pause. */
export const ANSWER_AFTER_QUIET_MS = 600
/** A finished question needs less waiting: they are done asking. */
export const ANSWER_QUESTION_AFTER_MS = 250
/** After it is spoken to or answers, a colleague stays in the conversation this long: whatever
 *  is said next may be for it without its name, and it decides whether to answer. */
const ENGAGED_MS = 90_000
/** A lookup still running this long gets a short word in the call, so nobody thinks it froze. */
const STILL_CHECKING_MS = 20_000
/** Words someone must say over a colleague before it stops talking. */
const BARGE_IN_WORDS = 3
const CONTEXT_LINES = 80
const LEAVE_AFTER_GOODBYE_MS = 4_500

export type LookupRequest = {
  meetingId: string
  botId: string
  request: string
  speaker: string
  /** The speaker reads as the colleague's owner, so the lookup may act for them. */
  asOwner: boolean
  title: string
  people: string[]
  /** The last stretch of the call, "Name: words" per line. */
  recent: string
  /** 'brief': getting ready as it joins, before anyone asks anything. */
  purpose?: 'brief'
}

type Engaged = { botId: string; speaker: string; until: number }

const engagedKey = (meetingId: string) => `voice-engaged:${meetingId}`
const briefKey = (meetingId: string, botId: string) => `voice-brief:${meetingId}:${botId}`

/** What a colleague gathers as it joins, so the questions it is likely to get need no lookup. */
function briefRequest(ownerName: string, meeting: Meeting): string {
  return [
    `You just joined the call "${meeting.title}"${meeting.people.length ? ` with ${meeting.people.join(', ')}` : ''}. Before anyone asks you anything, get ready for what you are most likely to be asked.`,
    `Gather: ${ownerName}'s calendar for today and tomorrow (times, titles, who), what you know about the people in this call and the topic, and open items about it in your files, notes from past meetings and connected apps.`,
    'Reply with plain facts only, under 250 words. Skip anything you could not find.'
  ].join(' ')
}

export type DesktopLookup = (request: LookupRequest, signal: AbortSignal) => Promise<string>

/** Speech runs at about this many words a second; a sentence is heard for roughly that long. */
const WORDS_PER_SECOND = 2.6
const RECENT_LINES = 30

type Pending = {
  botId: string
  speaker: string
  text: string
  intent: Addressing['intent']
  /** Said without its name while it is in the conversation: it answers only if it was meant for it. */
  maybe: boolean
  timer: ReturnType<typeof setTimeout>
}

type Asked = Omit<Pending, 'timer'>

type Active = {
  botId: string
  answer: string
  abort: AbortController
  /** Checking: waiting on a lookup, which talk in the room never cuts short. */
  phase: 'thinking' | 'checking' | 'speaking'
  /** When the audio sent so far should have finished playing. */
  audibleUntil: number
  /** It already looked something up: talk in the room no longer throws that work away. */
  looked: boolean
}

type Room = {
  pending?: Pending
  active?: Active
  engaged?: Engaged
  /** Colleagues already getting ready for this call. */
  prepared: Set<string>
  /** Said to a colleague while it was still working on its last answer; answered right after it. */
  queued?: Asked
  /** What each person has said since they last paused, so a name and its question join up. */
  turns: Map<string, { text: string; at: number }>
}

export class VoiceDirector {
  private readonly rooms = new Map<string, Room>()
  private answers = 0

  constructor(private readonly deps: VoiceDeps) {}

  private room(meetingId: string): Room {
    let room = this.rooms.get(meetingId)
    if (!room) {
      room = { turns: new Map(), prepared: new Set() }
      this.rooms.set(meetingId, room)
    }
    return room
  }

  /** The colleagues in this call that may answer out loud. */
  private async speakers(meeting: Meeting): Promise<ColleagueProfile[]> {
    const found: ColleagueProfile[] = []
    for (const attendance of meeting.colleagues) {
      if (attendance.state !== 'in_call') {
        continue
      }
      const colleague = await this.deps.colleague(attendance.botId)
      if (colleague) {
        found.push(colleague)
      }
    }
    return found
  }

  private async isOwner(meeting: Meeting, speaker: string): Promise<boolean> {
    const settings = await this.deps.settings()
    return isOwnerSpeaker(speaker, {
      ownerName: settings?.ownerName,
      claimed: meeting.ownerSpeakers ?? [],
      remembered: settings?.ownerCallNames ?? [],
      people: meeting.people
    })
  }

  /** A colleague is in the call: it gathers what it will likely be asked, once per call. */
  async joined(meetingId: string, botId: string): Promise<void> {
    const room = this.room(meetingId)
    if (room.prepared.has(botId)) {
      return
    }
    room.prepared.add(botId)
    const [meeting, colleague, settings, done] = await Promise.all([
      this.deps.meeting(meetingId),
      this.deps.colleague(botId),
      this.deps.settings(),
      this.deps.store.get<{ text: string }>(briefKey(meetingId, botId))
    ])
    const desktop = this.deps.desktop(botId)
    if (!meeting || !colleague || colleague.speaking === 'off' || done || !desktop) {
      if (!desktop) {
        // No computer yet: try again when someone next speaks.
        room.prepared.delete(botId)
      }
      return
    }
    const ownerName = settings?.ownerName || 'your owner'
    this.deps.keepAlive(
      desktop(
        {
          meetingId,
          botId,
          request: briefRequest(ownerName, meeting),
          speaker: ownerName,
          asOwner: true,
          title: meeting.title,
          people: meeting.people,
          recent: '',
          purpose: 'brief'
        },
        new AbortController().signal
      )
        .then((text) =>
          text.trim()
            ? this.deps.store.put(briefKey(meetingId, botId), { text: text.slice(0, 6000) })
            : undefined
        )
        .catch((error) =>
          this.deps.log('brief failed', error instanceof Error ? error.message : error)
        )
    )
  }

  private engage(meetingId: string, room: Room, engaged: Engaged): void {
    room.engaged = engaged
    void this.deps.store.put(engagedKey(meetingId), engaged).catch(() => undefined)
  }

  /** A finished stretch of speech from a person in the call. */
  async heard(meetingId: string, speaker: string, text: string): Promise<void> {
    if (!this.deps.reply || !this.deps.speak) {
      return
    }
    const meeting = await this.deps.meeting(meetingId)
    if (!meeting || meeting.state !== 'in_call') {
      return
    }
    const room = this.room(meetingId)
    const now = this.deps.now()
    const previous = room.turns.get(speaker)
    const turn =
      previous && now - previous.at < 6_000 ? `${previous.text} ${text}`.slice(-600) : text
    room.turns.set(speaker, { text: turn, at: now })

    const colleagues = await this.speakers(meeting)
    for (const colleague of colleagues) {
      if (!room.prepared.has(colleague.botId)) {
        void this.joined(meetingId, colleague.botId)
      }
    }
    room.engaged ??= await this.deps.store.get<Engaged>(engagedKey(meetingId))
    let addressing = addressedTo(turn, colleagues)
    let maybe = false
    if (!addressing && room.pending?.speaker === speaker) {
      addressing = { botId: room.pending.botId, intent: room.pending.intent }
      maybe = room.pending.maybe
    }
    const engaged = room.engaged
    if (
      !addressing &&
      engaged &&
      engaged.until > now &&
      colleagues.some((entry) => entry.botId === engaged.botId)
    ) {
      addressing = { botId: engaged.botId, intent: 'ask' }
      maybe = !(engaged.speaker === speaker && isQuestion(text))
    }
    // One colleague in the call and a line that calls a name nobody here has: likely its name,
    // misheard. It answers only if the line was meant for it.
    if (
      !addressing &&
      colleagues.length === 1 &&
      callsSomeone(turn, [...meeting.people, ...colleagues.map((entry) => entry.name)])
    ) {
      addressing = { botId: colleagues[0]!.botId, intent: 'ask' }
      maybe = true
    }
    if (!addressing) {
      this.wait(meetingId)
      return
    }
    const target = colleagues.find((entry) => entry.botId === addressing.botId)
    if (addressing.intent === 'ask' && target?.speaking === 'off') {
      return
    }
    // Anyone may tell it to be quiet; only its owner gets answers, unless it answers anyone.
    if (
      addressing.intent !== 'quiet' &&
      target?.answers !== 'anyone' &&
      !(await this.isOwner(meeting, speaker))
    ) {
      room.turns.delete(speaker)
      this.wait(meetingId)
      return
    }
    if (addressing.intent === 'quiet') {
      this.hush(meetingId, addressing.botId)
      room.queued = undefined
      room.turns.delete(speaker)
      this.clearPending(room)
      return
    }
    if (!maybe) {
      this.engage(meetingId, room, { botId: addressing.botId, speaker, until: now + ENGAGED_MS })
    }
    const asked: Asked = {
      botId: addressing.botId,
      speaker,
      text: turn,
      intent: addressing.intent,
      maybe
    }
    // Still thinking or checking for this colleague: never cut that short, answer this next.
    const active = room.active
    if (
      active?.botId === addressing.botId &&
      active.phase !== 'speaking' &&
      addressing.intent === 'ask'
    ) {
      if (!maybe || !room.queued || room.queued.maybe) {
        room.queued = asked
      }
      room.turns.delete(speaker)
      return
    }
    this.queue(
      meetingId,
      asked,
      /[?]\s*$/.test(turn) ? ANSWER_QUESTION_AFTER_MS : ANSWER_AFTER_QUIET_MS
    )
  }

  private queue(meetingId: string, asked: Asked, delayMs: number): void {
    const room = this.room(meetingId)
    this.clearPending(room)
    room.pending = { ...asked, timer: setTimeout(() => this.fire(meetingId), delayMs) }
    this.deps.send(meetingId, { type: 'voice', botId: asked.botId, state: 'thinking' })
    this.deps.keepAlive(new Promise((resolve) => setTimeout(resolve, delayMs + 50)))
  }

  /** Someone is still talking: an answer waits, and one being said stops if they talk over it. */
  partial(meetingId: string, speaker: string, text: string): void {
    const room = this.rooms.get(meetingId)
    if (!room) {
      return
    }
    this.wait(meetingId)
    const words = text.trim().split(/\s+/).filter(Boolean).length
    const active = room.active
    const talking =
      (active?.phase === 'thinking' && !active.looked) ||
      (active?.phase === 'speaking' && active.audibleUntil > this.deps.now())
    if (active && talking && words >= BARGE_IN_WORDS && speaker) {
      this.hush(meetingId, active.botId)
    }
  }

  /** The call ended or the colleague left: nothing more is said. */
  forget(meetingId: string): void {
    const room = this.rooms.get(meetingId)
    if (room) {
      this.clearPending(room)
      room.active?.abort.abort()
      this.rooms.delete(meetingId)
    }
  }

  private wait(meetingId: string): void {
    const pending = this.rooms.get(meetingId)?.pending
    if (pending) {
      clearTimeout(pending.timer)
      pending.timer = setTimeout(() => this.fire(meetingId), ANSWER_AFTER_QUIET_MS)
    }
  }

  private clearPending(room: Room): void {
    if (room.pending) {
      clearTimeout(room.pending.timer)
      room.pending = undefined
    }
  }

  private hush(meetingId: string, botId: string): void {
    const room = this.rooms.get(meetingId)
    if (room?.active?.botId === botId) {
      room.active.abort.abort()
      room.active = undefined
    }
    this.deps.send(meetingId, { type: 'hush', botId })
    this.deps.send(meetingId, { type: 'voice', botId, state: 'idle' })
  }

  private fire(meetingId: string): void {
    const room = this.rooms.get(meetingId)
    const pending = room?.pending
    if (!room || !pending) {
      return
    }
    room.pending = undefined
    room.turns.delete(pending.speaker)
    this.deps.keepAlive(
      this.answer(meetingId, pending).catch((error) => {
        this.deps.log('answer failed', error instanceof Error ? error.message : error)
        this.deps.send(meetingId, { type: 'voice', botId: pending.botId, state: 'idle' })
      })
    )
  }

  private async answer(meetingId: string, pending: Pending): Promise<void> {
    const room = this.room(meetingId)
    const colleague = await this.deps.colleague(pending.botId)
    const meeting = await this.deps.meeting(meetingId)
    if (!colleague || !meeting || meeting.state !== 'in_call') {
      return
    }
    if (pending.intent !== 'leave' && colleague.speaking === 'off') {
      this.deps.send(meetingId, { type: 'voice', botId: pending.botId, state: 'idle' })
      return
    }
    room.active?.abort.abort()
    const active: Active = {
      botId: pending.botId,
      answer: `a${++this.answers}`,
      abort: new AbortController(),
      phase: 'thinking',
      audibleUntil: 0,
      looked: false
    }
    room.active = active
    const voiceId = colleague.voiceId ?? defaultVoiceFor(colleague.botId)
    const said: string[] = []
    /** `aside`: a word while it keeps checking, which leaves it checking. */
    const startedAt = this.deps.now()
    let wroteAt = 0
    const say = async (sentence: string, aside = false): Promise<void> => {
      if (active.abort.signal.aborted) {
        return
      }
      wroteAt ||= this.deps.now()
      const audio = await this.deps.speak!(sentence, voiceId, {
        previous: said.at(-1),
        signal: active.abort.signal
      })
      if (active.abort.signal.aborted) {
        return
      }
      if (!aside && active.phase !== 'speaking') {
        active.phase = 'speaking'
        this.deps.send(meetingId, { type: 'voice', botId: pending.botId, state: 'speaking' })
      }
      const seconds = sentence.split(/\s+/).length / WORDS_PER_SECOND + 0.4
      active.audibleUntil = Math.max(active.audibleUntil, this.deps.now()) + seconds * 1000
      this.deps.send(meetingId, {
        type: 'say',
        botId: pending.botId,
        answer: active.answer,
        seq: said.length,
        text: sentence,
        audio: toBase64(audio)
      })
      if (said.length === 0) {
        // Where the wait goes: writing the first words, then voicing them.
        this.deps.log('timing', {
          written: wroteAt - startedAt,
          voiced: this.deps.now() - wroteAt,
          total: this.deps.now() - startedAt
        })
      }
      said.push(sentence)
    }

    try {
      if (pending.intent === 'leave') {
        await say("Sure thing. I'll head out now and send the notes after the call.")
        await new Promise((resolve) => setTimeout(resolve, LEAVE_AFTER_GOODBYE_MS))
        await this.deps.leave(meetingId, pending.botId)
        return
      }
      const settings = await this.deps.settings()
      const lines = (await this.deps.transcript(meetingId)).slice(-CONTEXT_LINES)
      const ownerName = settings?.ownerName || 'my owner'
      const desktop = this.deps.desktop(pending.botId)
      const lookup = desktop
        ? async (request: string, signal: AbortSignal): Promise<string> => {
            const still = setTimeout(() => {
              if (active.phase === 'checking' && !signal.aborted) {
                void say('Still checking, give me a moment.', true).catch(() => undefined)
              }
            }, STILL_CHECKING_MS)
            const found = await desktop(
              {
                meetingId,
                botId: pending.botId,
                request,
                speaker: pending.speaker,
                asOwner: await this.isOwner(meeting, pending.speaker),
                title: meeting.title,
                people: meeting.people,
                recent: transcriptText(lines.slice(-RECENT_LINES))
              },
              signal
            ).finally(() => clearTimeout(still))
            if (!signal.aborted) {
              active.looked = true
              active.phase = 'thinking'
              this.deps.send(meetingId, { type: 'voice', botId: pending.botId, state: 'thinking' })
            }
            return found
          }
        : null
      await this.deps.reply!(
        {
          colleague: { name: colleague.name, role: colleague.role, soul: colleague.soul },
          ownerName,
          productName: this.deps.productName,
          title: meeting.title,
          people: meeting.people,
          transcript: transcriptText(lines),
          speaker: pending.speaker,
          question: pending.text,
          maybe: pending.maybe,
          brief: (await this.deps.store.get<{ text: string }>(briefKey(meetingId, pending.botId)))
            ?.text
        },
        {
          onSentence: (sentence) => say(sentence),
          leave: async () => {
            await new Promise((resolve) => setTimeout(resolve, LEAVE_AFTER_GOODBYE_MS))
            await this.deps.leave(meetingId, pending.botId)
          },
          onChecking: () => {
            active.phase = 'checking'
            this.deps.send(meetingId, { type: 'voice', botId: pending.botId, state: 'checking' })
          },
          lookup
        },
        active.abort.signal
      )
    } catch (error) {
      if (!active.abort.signal.aborted) {
        throw error
      }
    } finally {
      const current = room.active === active
      if (current) {
        room.active = undefined
        if (said.length > 0 || !pending.maybe) {
          this.engage(meetingId, room, {
            botId: pending.botId,
            speaker: pending.speaker,
            until: this.deps.now() + ENGAGED_MS
          })
        }
        this.deps.send(meetingId, { type: 'voice', botId: pending.botId, state: 'idle' })
      }
      if (said.length > 0) {
        await this.deps.addSpokenLine(meetingId, pending.botId, colleague.name, said.join(' '))
      }
      const next = room.queued
      if (current && next && !room.active && !room.pending && this.rooms.get(meetingId) === room) {
        room.queued = undefined
        this.queue(meetingId, next, 0)
      }
    }
  }
}

function toBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes)
  let binary = ''
  for (let index = 0; index < view.length; index += 0x8000) {
    binary += String.fromCharCode(...view.subarray(index, index + 0x8000))
  }
  return btoa(binary)
}
