import { describe, expect, it } from 'vitest'
import { occurrences, parseCalendar } from '../src/ics'
import { findMeetingLink, meetingKey } from '../src/meeting-links'

const GOOGLE_INVITE = [
  'BEGIN:VCALENDAR',
  'METHOD:REQUEST',
  'BEGIN:VTIMEZONE',
  'TZID:America/Chicago',
  'END:VTIMEZONE',
  'BEGIN:VEVENT',
  'DTSTART;TZID=America/Chicago:20261218T100000',
  'DTEND;TZID=America/Chicago:20261218T103000',
  'UID:abc123@google.com',
  'SEQUENCE:2',
  'ORGANIZER;CN=Mabast:mailto:Mabast@OctoTEK.io',
  'ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;CN=nova.sarah@meet.pi',
  ' ntella.ai:mailto:nova.sarah@meet.pintella.ai',
  'SUMMARY:Q1 planning\\, budget',
  'DESCRIPTION:Join with Google Meet: https://meet.google.com/abc-defg-hij\\nOr dial in',
  'X-GOOGLE-CONFERENCE:https://meet.google.com/abc-defg-hij',
  'END:VEVENT',
  'END:VCALENDAR'
].join('\r\n')

describe('parseCalendar', () => {
  it('reads a Google invite: zone, folded lines, escapes, people and link', () => {
    const { method, events } = parseCalendar(GOOGLE_INVITE)
    expect(method).toBe('REQUEST')
    expect(events).toHaveLength(1)
    const event = events[0]!
    expect(new Date(event.start).toISOString()).toBe('2026-12-18T16:00:00.000Z')
    expect(event.durationMs).toBe(30 * 60_000)
    expect(event.summary).toBe('Q1 planning, budget')
    expect(event.sequence).toBe(2)
    expect(event.organizer).toEqual({ email: 'mabast@octotek.io', name: 'Mabast' })
    expect(event.attendees[0]?.email).toBe('nova.sarah@meet.pintella.ai')
    expect(event.link).toEqual({
      platform: 'google_meet',
      url: 'https://meet.google.com/abc-defg-hij'
    })
    expect(event.cancelled).toBe(false)
  })

  it('reads an Outlook Teams invite with a Windows zone name across DST', () => {
    const outlook = [
      'BEGIN:VCALENDAR',
      'METHOD:REQUEST',
      'BEGIN:VEVENT',
      'DTSTART;TZID=Eastern Standard Time:20260715T140000',
      'DTEND;TZID=Eastern Standard Time:20260715T150000',
      'UID:040000008200E00074C5B7101A82E008',
      'LOCATION:Microsoft Teams Meeting',
      'X-MICROSOFT-SKYPETEAMSMEETINGURL:https://teams.microsoft.com/l/meetup-join/19%3ameeting_YTk@thread.v2/0?context=%7b%22Tid%22%3a%22x%22%7d',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')
    const event = parseCalendar(outlook).events[0]!
    expect(new Date(event.start).toISOString()).toBe('2026-07-15T18:00:00.000Z')
    expect(event.link?.platform).toBe('microsoft_teams')
  })

  it('uses a custom VTIMEZONE when the zone has no known name', () => {
    const custom = [
      'BEGIN:VCALENDAR',
      'BEGIN:VTIMEZONE',
      'TZID:Customized Time Zone',
      'BEGIN:STANDARD',
      'DTSTART:16010101T020000',
      'TZOFFSETTO:-0600',
      'RRULE:FREQ=YEARLY;BYDAY=1SU;BYMONTH=11',
      'END:STANDARD',
      'BEGIN:DAYLIGHT',
      'DTSTART:16010101T020000',
      'TZOFFSETTO:-0500',
      'RRULE:FREQ=YEARLY;BYDAY=2SU;BYMONTH=3',
      'END:DAYLIGHT',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'UID:x1',
      'DTSTART;TZID=Customized Time Zone:20260601T090000',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:x2',
      'DTSTART;TZID=Customized Time Zone:20261201T090000',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\n')
    const [summer, winter] = parseCalendar(custom).events
    expect(new Date(summer!.start).toISOString()).toBe('2026-06-01T14:00:00.000Z')
    expect(new Date(winter!.start).toISOString()).toBe('2026-12-01T15:00:00.000Z')
  })

  it('treats a cancel as cancelled', () => {
    const cancel = GOOGLE_INVITE.replace('METHOD:REQUEST', 'METHOD:CANCEL')
    expect(parseCalendar(cancel).events[0]?.cancelled).toBe(true)
  })
})

describe('occurrences', () => {
  it('keeps a weekly meeting at the same wall-clock time across DST and skips EXDATE', () => {
    const weekly = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:standup',
      'DTSTART;TZID=America/Chicago:20261026T090000',
      'DTEND;TZID=America/Chicago:20261026T091500',
      'RRULE:FREQ=WEEKLY;BYDAY=MO,WE',
      'EXDATE;TZID=America/Chicago:20261104T090000',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\n')
    const event = parseCalendar(weekly).events[0]!
    const list = occurrences(event, Date.UTC(2026, 9, 26), Date.UTC(2026, 10, 10)).map((at) =>
      new Date(at).toISOString()
    )
    expect(list).toEqual([
      '2026-10-26T14:00:00.000Z',
      '2026-10-28T14:00:00.000Z',
      '2026-11-02T15:00:00.000Z',
      '2026-11-09T15:00:00.000Z'
    ])
  })

  it('handles monthly by ordinal weekday with COUNT', () => {
    const monthly = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:review',
      'DTSTART:20260113T170000Z',
      'RRULE:FREQ=MONTHLY;BYDAY=2TU;COUNT=3',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\n')
    const event = parseCalendar(monthly).events[0]!
    const list = occurrences(event, 0, Date.UTC(2027, 0, 1)).map((at) =>
      new Date(at).toISOString().slice(0, 10)
    )
    expect(list).toEqual(['2026-01-13', '2026-02-10', '2026-03-10'])
  })
})

describe('meeting links', () => {
  it('finds Zoom links through Outlook safe links and keys them by meeting id', () => {
    const text =
      'Join: https://nam12.safelinks.protection.outlook.com/?url=https%3A%2F%2Fus02web.zoom.us%2Fj%2F84512345678%3Fpwd%3Dabc&data=x'
    const link = findMeetingLink(text)
    expect(link).toEqual({ platform: 'zoom', url: 'https://us02web.zoom.us/j/84512345678?pwd=abc' })
    expect(meetingKey(link!)).toBe('zoom:84512345678')
  })

  it('ignores text with no meeting link', () => {
    expect(findMeetingLink('Lunch at noon, https://example.com/menu')).toBeNull()
  })
})
