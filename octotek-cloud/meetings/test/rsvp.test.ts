import { describe, expect, it } from 'vitest'
import { parseCalendar } from '../src/ics'
import { eventToAccept, rsvpCalendar, rsvpMail } from '../src/rsvp'

const INVITE = [
  'BEGIN:VCALENDAR',
  'METHOD:REQUEST',
  'BEGIN:VEVENT',
  'UID:evt-9@google.com',
  'SEQUENCE:3',
  'DTSTART:20261218T160000Z',
  'DTEND:20261218T163000Z',
  'SUMMARY:Q1 plan\\, budget; and a very long title that goes on past the folding width of the file',
  'ORGANIZER:mailto:sarah@acme.com',
  'ATTENDEE;PARTSTAT=NEEDS-ACTION:mailto:Nova.Sarah@meet.pintella.ai',
  'LOCATION:https://meet.google.com/abc-defg-hij',
  'END:VEVENT',
  'END:VCALENDAR'
].join('\n')

describe('rsvp', () => {
  const invite = parseCalendar(INVITE)
  const address = 'nova.sarah@meet.pintella.ai'

  it('answers only the organizer of a request that lists the colleague', () => {
    expect(eventToAccept(invite.events, 'REQUEST', 'sarah@acme.com', address)?.uid).toBe(
      'evt-9@google.com'
    )
    expect(eventToAccept(invite.events, 'REQUEST', 'someone@else.com', address)).toBeNull()
    expect(eventToAccept(invite.events, 'CANCEL', 'sarah@acme.com', address)).toBeNull()
    expect(eventToAccept(invite.events, 'REQUEST', 'sarah@acme.com', 'pip.sarah@x.ai')).toBeNull()
  })

  it('writes a REPLY that reads back as the same event, accepted', () => {
    const event = invite.events[0]!
    const text = rsvpCalendar({
      event,
      attendee: { email: address, name: 'Nova "N" Ray' },
      now: Date.UTC(2026, 11, 17)
    })
    for (const line of text.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
    const back = parseCalendar(text)
    expect(back.method).toBe('REPLY')
    expect(back.events[0]).toMatchObject({
      uid: 'evt-9@google.com',
      sequence: 3,
      summary: event.summary,
      start: Date.UTC(2026, 11, 18, 16)
    })
    expect(back.events[0]!.attendees).toEqual([
      expect.objectContaining({ email: address, status: 'ACCEPTED' })
    ])
  })

  it('threads the mail to the invite', () => {
    const raw = rsvpMail({
      event: invite.events[0]!,
      attendee: { email: address, name: 'Nova' },
      inReplyTo: '<abc@mail.gmail.com>',
      now: Date.UTC(2026, 11, 17),
      mailDomain: 'meet.pintella.ai',
      randomId: () => 'id1'
    })
    expect(raw).toContain('In-Reply-To: <abc@mail.gmail.com>\r\n')
    expect(raw).toContain('To: <sarah@acme.com>\r\n')
    expect(raw).toContain('Content-Type: text/calendar; charset=UTF-8; method=REPLY')
  })
})
