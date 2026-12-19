import { describe, expect, it } from 'vitest'
import { MeetingsAccount, type RecallPort } from '../src/account'
import { parseCalendar } from '../src/ics'
import type { InviteMail } from '../src/invite-mail'
import { MemoryKv } from '../src/kv'
import type { BotRequest } from '../src/recall'
import type { ColleagueProfile, LiveEvent } from '../src/types'

const NOVA: ColleagueProfile = {
  botId: 'bot-nova',
  name: 'Nova',
  role: 'Designer',
  address: 'nova.sarah@meet.pintella.ai',
  soul: 'I care about clean layouts.',
  language: 'en',
  invitePolicy: 'me',
  updatedAt: 0
}

function setup(start = Date.UTC(2026, 11, 17, 15)) {
  let now = start
  let ids = 0
  const created: BotRequest[] = []
  const calls: string[] = []
  const live: LiveEvent[] = []
  const recall: RecallPort = {
    createBot: async (request) => (created.push(request), { id: `rb${created.length}` }),
    rescheduleBot: async (id, at) => (
      calls.push(`reschedule ${id} ${new Date(at).toISOString()}`),
      { id }
    ),
    deleteScheduledBot: async (id) => void calls.push(`delete ${id}`),
    leaveCall: async (id) => void calls.push(`leave ${id}`),
    deleteMedia: async (id) => void calls.push(`media ${id}`)
  }
  const account = new MeetingsAccount(new MemoryKv(), {
    account: 'acct-1',
    productName: 'Pintella™',
    now: () => now,
    randomId: () => `m${++ids}`,
    recall,
    tileUrl: async (meeting, bot) => `https://meet.pintella.ai/tile/${meeting}.${bot}`,
    realtimeUrl: async (meeting) => `https://meet.pintella.ai/v1/recall/realtime/${meeting}`,
    notes: async (input) => ({
      summary: `${input.colleague.name} heard: ${input.transcript}`,
      decisions: [],
      actionItems: [],
      openQuestions: [],
      highlights: []
    }),
    broadcast: (_id, event) => void live.push(event)
  })
  return { account, created, calls, live, tick: (ms: number) => (now += ms), at: () => now }
}

async function withNova(account: MeetingsAccount) {
  await account.saveSettings({
    handle: 'sarah',
    ownerName: 'Sarah',
    ownerEmails: ['sarah@acme.com'],
    timeZone: 'America/Chicago'
  })
  await account.saveColleague(NOVA)
}

function mail(from: string, ics: string): InviteMail {
  return { from, subject: 'Invitation', calendar: parseCalendar(ics), link: null }
}

function event(lines: string[], method = 'REQUEST'): string {
  return [
    'BEGIN:VCALENDAR',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    ...lines,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\n')
}

describe('MeetingsAccount', () => {
  it('runs a pasted link from join to notes, and drops Recall’s copy after', async () => {
    const { account, created, calls } = setup()
    await withNova(account)
    const meeting = await account.join({
      link: { platform: 'zoom', url: 'https://zoom.us/j/123456789' },
      botIds: ['bot-nova', 'unknown']
    })
    expect(created).toHaveLength(1)
    expect(created[0]).toMatchObject({
      botName: 'Nova · Designer',
      transcribe: true,
      platform: 'zoom'
    })
    expect(created[0]?.joinMessage).toContain("Sarah's Pintella™ colleague")

    await account.botStatus({ meetingId: meeting.id, recallBotId: 'rb1', code: 'joining_call' })
    await account.botStatus({
      meetingId: meeting.id,
      recallBotId: 'rb1',
      code: 'in_call_recording'
    })
    expect((await account.meeting(meeting.id))?.state).toBe('in_call')

    const said = (name: string, id: number, words: string[], start: number) =>
      account.realtime(meeting.id, {
        event: 'transcript.data',
        data: {
          data: {
            participant: { id, name },
            words: words.map((text, index) => ({
              text,
              start_timestamp: { relative: start + index },
              end_timestamp: { relative: start + index + 0.5 }
            }))
          },
          bot: { id: 'rb1' }
        }
      })
    await said('Dan', 7, ['Ship', 'it', 'Friday.'], 0)
    await said('Dan', 7, ['Agreed?'], 4)
    await said('Ann', 8, ['Yes.'], 6)
    const transcript = await account.transcript(meeting.id)
    expect(transcript.map((line) => `${line.speaker}: ${line.text}`)).toEqual([
      'Dan: Ship it Friday. Agreed?',
      'Ann: Yes.'
    ])

    await account.botStatus({ meetingId: meeting.id, recallBotId: 'rb1', code: 'done' })
    expect((await account.meeting(meeting.id))?.state).toBe('writing_notes')
    await account.tick()
    const done = await account.meeting(meeting.id)
    expect(done?.state).toBe('ready')
    expect(done?.notes?.summary).toContain('[0:00] Dan: Ship it Friday. Agreed?')
    expect(calls).toContain('media rb1')
  })

  it('only transcribes once when two colleagues join the same call', async () => {
    const { account, created } = setup()
    await withNova(account)
    await account.saveColleague({ ...NOVA, botId: 'bot-ledger', name: 'Ledger', role: 'Finance' })
    await account.join({
      link: { platform: 'google_meet', url: 'https://meet.google.com/abc-defg-hij' },
      botIds: ['bot-nova', 'bot-ledger']
    })
    expect(created.map((request) => [request.botName, request.transcribe])).toEqual([
      ['Nova · Designer', true],
      ['Ledger · Finance', false]
    ])
  })

  it('books an owner’s invite, follows a time change, and cancels with the organizer', async () => {
    const { account, created, calls } = setup()
    await withNova(account)
    const base = [
      'UID:evt-1',
      'DTSTART:20261218T160000Z',
      'DTEND:20261218T163000Z',
      'SUMMARY:Design review',
      'ORGANIZER:mailto:sarah@acme.com',
      'LOCATION:https://meet.google.com/abc-defg-hij'
    ]
    const first = await account.invite(
      'bot-nova',
      mail('sarah@acme.com', event([...base, 'SEQUENCE:0'])),
      true
    )
    expect(first.kind).toBe('scheduled')
    expect(created).toHaveLength(1)
    expect(new Date(created[0]!.joinAt!).toISOString()).toBe('2026-12-18T15:59:00.000Z')

    const moved = base.map((line) =>
      line.replace('T160000Z', 'T170000Z').replace('T163000Z', 'T173000Z')
    )
    expect(
      (
        await account.invite(
          'bot-nova',
          mail('sarah@acme.com', event([...moved, 'SEQUENCE:1'])),
          true
        )
      ).kind
    ).toBe('updated')
    expect(calls).toContain('reschedule rb1 2026-12-18T16:59:00.000Z')
    expect(created).toHaveLength(1)

    // An older copy of the invite arriving late changes nothing.
    await account.invite('bot-nova', mail('sarah@acme.com', event([...base, 'SEQUENCE:0'])), true)
    expect((await account.meetings())[0]?.start).toBe(Date.UTC(2026, 11, 18, 17))

    const cancelled = await account.invite(
      'bot-nova',
      mail('sarah@acme.com', event([...moved, 'SEQUENCE:2'], 'CANCEL')),
      true
    )
    expect(cancelled.kind).toBe('cancelled')
    expect(calls).toContain('delete rb1')
    expect((await account.meetings())[0]?.state).toBe('cancelled')
  })

  it('holds a stranger’s invite (or an unverified sender) until the owner approves', async () => {
    const { account, created } = setup()
    await withNova(account)
    const ics = event([
      'UID:evt-2',
      'DTSTART:20261218T160000Z',
      'SUMMARY:Sales pitch',
      'LOCATION:https://zoom.us/j/999888777'
    ])
    const stranger = await account.invite('bot-nova', mail('rep@vendor.com', ics), true)
    expect(stranger.kind).toBe('needs_approval')
    const spoofed = await account.invite(
      'bot-nova',
      mail('sarah@acme.com', ics.replace('evt-2', 'evt-3')),
      false
    )
    expect(spoofed.kind).toBe('needs_approval')
    expect(created).toHaveLength(0)
    await account.approve(stranger.kind === 'needs_approval' ? stranger.meetingIds[0]! : '')
    expect(created).toHaveLength(1)
  })

  it('books a weekly invite a week ahead and adds dates as time passes', async () => {
    const { account, created, tick } = setup(Date.UTC(2026, 11, 14, 12))
    await withNova(account)
    const ics = event([
      'UID:standup',
      'DTSTART;TZID=America/Chicago:20261214T090000',
      'DTEND;TZID=America/Chicago:20261214T091500',
      'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
      'ORGANIZER:mailto:sarah@acme.com',
      'LOCATION:https://teams.microsoft.com/l/meetup-join/19%3ameeting_x%40thread.v2/0'
    ])
    await account.invite('bot-nova', mail('sarah@acme.com', ics), true)
    expect(created.map((request) => new Date(request.joinAt!).toISOString().slice(0, 10))).toEqual([
      '2026-12-14',
      '2026-12-16',
      '2026-12-18'
    ])
    tick(3 * 24 * 3600_000)
    await account.tick()
    expect(created.map((request) => new Date(request.joinAt!).toISOString().slice(0, 10))).toEqual([
      '2026-12-14',
      '2026-12-16',
      '2026-12-18',
      '2026-12-21',
      '2026-12-23'
    ])
  })

  it('leaves when someone in the call types "Nova, leave"', async () => {
    const { account, calls } = setup()
    await withNova(account)
    const meeting = await account.join({
      link: { platform: 'zoom', url: 'https://zoom.us/j/1234567890' },
      botIds: ['bot-nova']
    })
    await account.botStatus({
      meetingId: meeting.id,
      recallBotId: 'rb1',
      code: 'in_call_recording'
    })
    await account.realtime(meeting.id, {
      event: 'participant_events.chat_message',
      data: {
        data: { participant: { name: 'Dan' }, data: { text: 'Nova, please leave' } } as never
      }
    })
    expect(calls).toContain('leave rb1')
  })

  it('deletes every meeting and what was kept about it, but not the colleagues', async () => {
    const { account } = setup()
    await withNova(account)
    const kv = (account as unknown as { kv: MemoryKv }).kv
    await account.invite(
      'bot-nova',
      mail(
        'sarah@acme.com',
        event([
          'UID:evt-1',
          'DTSTART:20261218T160000Z',
          'DTEND:20261218T163000Z',
          'SUMMARY:Design review',
          'ORGANIZER:mailto:sarah@acme.com',
          'LOCATION:https://meet.google.com/abc-defg-hij'
        ])
      ),
      true
    )
    const id = (await account.meetings())[0]!.id
    await kv.put(`voice-brief:${id}:bot-nova`, { text: 'Sarah has a review at 10.' })
    await kv.put(`noticed:${id}`, {
      decisions: ['Ship it'],
      actionItems: [],
      openQuestions: [],
      lines: 6,
      at: 1
    })
    expect((await account.detail(id))?.briefs).toEqual([
      { botId: 'bot-nova', text: 'Sarah has a review at 10.' }
    ])

    expect(await account.removeAll()).toBe(1)
    const left = [...kv.data.keys()].sort()
    expect(left).toEqual(['colleague:bot-nova', 'settings'])
  })

  it('reports a waiting-room timeout in words', async () => {
    const { account } = setup()
    await withNova(account)
    const meeting = await account.join({
      link: { platform: 'zoom', url: 'https://zoom.us/j/1234567890' },
      botIds: ['bot-nova']
    })
    await account.botStatus({ meetingId: meeting.id, recallBotId: 'rb1', code: 'in_waiting_room' })
    await account.botStatus({
      meetingId: meeting.id,
      recallBotId: 'rb1',
      code: 'call_ended',
      subCode: 'timeout_exceeded_waiting_room_timeout'
    })
    const after = await account.meeting(meeting.id)
    expect(after?.state).toBe('failed')
    expect(after?.colleagues[0]?.detail).toBe('Nobody let it in from the waiting room.')
  })
})
