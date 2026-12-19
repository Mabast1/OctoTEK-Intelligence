// Pintella: IPC for a colleague's Meetings tab. Every argument is checked here; the service trusts it.
import { shell, type IpcMainInvokeEvent } from 'electron'
import {
  followUpMailto,
  isMeetingVoiceId,
  isAnswersMode,
  isSpeakingMode,
  type InvitePolicy
} from '../../../shared/octotek/meetings'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import * as meetings from '../../octotek/meetings/desktop-meetings'

const ID = /^[\w.:-]{1,128}$/
const EMAIL = /^[^\s@,;<>"]{1,64}@[^\s@,;<>"]{1,190}$/
const POLICIES: InvitePolicy[] = ['me', 'my_domain', 'anyone']
const LOOK = /^[\w-]{1,120}$/
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const isPng = (bytes: Buffer): boolean => bytes.length > 64 && bytes.subarray(0, 8).equals(PNG)
const isJpeg = (bytes: Buffer): boolean =>
  bytes.length > 64 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff

const id = (value: unknown): string | null =>
  typeof value === 'string' && ID.test(value) ? value : null
const bad = { ok: false as const, error: 'invalid_request' }
const fields = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? Object.fromEntries(Object.entries(value)) : {}

export function registerOctotekMeetingsHandlers(ipc: IpcHandleRegistrar): void {
  // Open Meetings tabs per window, so a window that closes without saying so stops its share.
  const watching = new Map<number, number>()
  const watch = (event: IpcMainInvokeEvent, on: boolean) => {
    const sender = event.sender
    const count = watching.get(sender.id) ?? 0
    if (!on && count === 0) {
      return
    }
    if (count === 0) {
      sender.once('destroyed', () => {
        for (let left = watching.get(sender.id) ?? 0; left > 0; left--) {
          meetings.watchMeetings(false)
        }
        watching.delete(sender.id)
      })
    }
    watching.set(sender.id, count + (on ? 1 : -1))
    meetings.watchMeetings(on)
  }
  meetings.startMeetingsInBackground()

  ipc.handle('octotekMeetings:status', (_event, botId: unknown) => {
    const bot = id(botId)
    return bot ? meetings.colleagueMeetingsStatus(bot) : { available: false, reason: 'unsupported' }
  })
  ipc.handle('octotekMeetings:detail', (_event, meetingId: unknown) => {
    const meeting = id(meetingId)
    return meeting ? meetings.meetingDetail(meeting) : bad
  })
  ipc.handle('octotekMeetings:join', (_event, input: unknown) => {
    const body = fields(input)
    const botIds = Array.isArray(body.botIds)
      ? body.botIds.map(id).filter((entry): entry is string => !!entry)
      : []
    const url = typeof body.url === 'string' ? body.url.trim().slice(0, 4000) : ''
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : ''
    if (botIds.length === 0 || !url) {
      return bad
    }
    return meetings.joinMeeting({ botIds, url, ...(title ? { title } : {}) })
  })
  ipc.handle('octotekMeetings:leave', (_event, meetingId: unknown, botId: unknown) => {
    const meeting = id(meetingId)
    return meeting ? meetings.leaveMeeting(meeting, id(botId) ?? undefined) : bad
  })
  ipc.handle(
    'octotekMeetings:claimOwner',
    (_event, meetingId: unknown, speaker: unknown, mine: unknown) => {
      const meeting = id(meetingId)
      const name = typeof speaker === 'string' ? speaker.trim().slice(0, 120) : ''
      return meeting && name ? meetings.claimOwner(meeting, name, mine !== false) : bad
    }
  )
  ipc.handle('octotekMeetings:approve', (_event, meetingId: unknown) => {
    const meeting = id(meetingId)
    return meeting ? meetings.approveMeeting(meeting) : bad
  })
  ipc.handle('octotekMeetings:decline', (_event, meetingId: unknown) => {
    const meeting = id(meetingId)
    return meeting ? meetings.declineMeeting(meeting) : bad
  })
  ipc.handle('octotekMeetings:remove', (_event, meetingId: unknown) => {
    const meeting = id(meetingId)
    return meeting ? meetings.removeMeeting(meeting) : bad
  })
  ipc.handle(
    'octotekMeetings:followUp',
    (_event, meetingId: unknown, fresh: unknown, when: unknown) => {
      const meeting = id(meetingId)
      const label = typeof when === 'string' ? when.trim().slice(0, 120) : ''
      return meeting ? meetings.meetingFollowUp(meeting, fresh === true, label) : bad
    }
  )
  ipc.handle('octotekMeetings:removeAll', () => meetings.removeAllMeetings())
  ipc.handle('octotekMeetings:openMail', async (_event, input: unknown) => {
    const body = fields(input)
    const to = Array.isArray(body.to)
      ? body.to.filter((entry): entry is string => typeof entry === 'string' && EMAIL.test(entry))
      : []
    const subject = typeof body.subject === 'string' ? body.subject.slice(0, 200) : ''
    const text = typeof body.body === 'string' ? body.body.slice(0, 8000) : ''
    if (to.length > 50) {
      return false
    }
    // A mailto only fills in a draft that the owner still sends from their own mail app.
    await shell.openExternal(followUpMailto({ to, subject, body: text }))
    return true
  })
  ipc.handle('octotekMeetings:saveColleague', (_event, botId: unknown, settings: unknown) => {
    const bot = id(botId)
    const input = fields(settings)
    if (!bot) {
      return { available: false, reason: 'unsupported' }
    }
    const invitePolicy = POLICIES.find((policy) => policy === input.invitePolicy)
    const joinMessage =
      typeof input.joinMessage === 'string' ? input.joinMessage.trim().slice(0, 500) : undefined
    return meetings.saveColleagueMeetingSettings(bot, {
      ...(invitePolicy ? { invitePolicy } : {}),
      ...(joinMessage !== undefined ? { joinMessage } : {}),
      ...(input.voiceId === null || isMeetingVoiceId(input.voiceId)
        ? { voiceId: input.voiceId }
        : {}),
      ...(isSpeakingMode(input.speaking) ? { speaking: input.speaking } : {}),
      ...(isAnswersMode(input.answers) ? { answers: input.answers } : {})
    })
  })
  ipc.handle('octotekMeetings:previewVoice', (_event, voiceId: unknown, name: unknown) => {
    const label = typeof name === 'string' ? name.trim().slice(0, 40) : ''
    return isMeetingVoiceId(voiceId) ? meetings.previewVoice(voiceId, label) : bad
  })
  ipc.handle(
    'octotekMeetings:setCharacter',
    (_event, botId: unknown, look: unknown, png: unknown, still: unknown) => {
      const bot = id(botId)
      const picture =
        typeof png === 'string' && png.length < 2_000_000 ? Buffer.from(png, 'base64') : null
      const jpeg =
        typeof still === 'string' && still.length < 1_390_000 ? Buffer.from(still, 'base64') : null
      return bot && typeof look === 'string' && LOOK.test(look) && picture && isPng(picture)
        ? meetings.setColleagueCharacter(bot, look, picture, jpeg && isJpeg(jpeg) ? jpeg : null)
        : false
    }
  )
  ipc.handle('octotekMeetings:watch', (event, on: unknown) => watch(event, on === true))
}
