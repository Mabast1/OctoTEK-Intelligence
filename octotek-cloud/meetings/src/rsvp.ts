// The "Accepted" a colleague sends back to a calendar invite, so the organizer's calendar shows it
// coming. A standard iCalendar REPLY in a reply mail; built here, sent by the Email Worker.
import type { InviteEvent } from './ics'

export type RsvpInput = {
  event: InviteEvent
  /** The colleague's own address and name, exactly as the invite lists it. */
  attendee: { email: string; name: string }
  /** Message-ID of the invite mail; the reply must point at it. */
  inReplyTo: string
  now: number
  mailDomain: string
  randomId: () => string
}

/** The invite event to answer, or null when this mail shouldn't get an "Accepted". */
export function eventToAccept(
  events: InviteEvent[],
  method: string,
  from: string,
  address: string
): InviteEvent | null {
  if (method.toUpperCase() !== 'REQUEST') {
    return null
  }
  const own = address.toLowerCase()
  const sender = from.toLowerCase()
  const listed = events.filter(
    (event) =>
      !event.cancelled &&
      !event.allDay &&
      event.link &&
      event.organizer?.email.toLowerCase() === sender &&
      event.attendees.some((person) => person.email.toLowerCase() === own)
  )
  return listed.find((event) => event.recurrenceId === undefined) ?? listed[0] ?? null
}

function icsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function icsParam(value: string): string {
  return `"${value.replace(/["\r\n]/g, '')}"`
}

function icsTime(ms: number): string {
  return new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

/** Lines longer than 75 octets are folded, as the format requires. */
function fold(line: string): string {
  const bytes = new TextEncoder()
  const parts: string[] = []
  let current = ''
  for (const char of line) {
    const limit = parts.length === 0 ? 75 : 74
    if (bytes.encode(current + char).length > limit) {
      parts.push(current)
      current = char
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts.join('\r\n ')
}

export function rsvpCalendar(input: Pick<RsvpInput, 'event' | 'attendee' | 'now'>): string {
  const { event, attendee } = input
  const lines = [
    'BEGIN:VCALENDAR',
    'PRODID:-//Pintella//Meetings//EN',
    'VERSION:2.0',
    'METHOD:REPLY',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `SEQUENCE:${event.sequence}`,
    `DTSTAMP:${icsTime(input.now)}`,
    `DTSTART:${icsTime(event.recurrenceId ?? event.start)}`,
    ...(event.recurrenceId !== undefined ? [`RECURRENCE-ID:${icsTime(event.recurrenceId)}`] : []),
    ...(event.organizer ? [`ORGANIZER:mailto:${event.organizer.email}`] : []),
    `ATTENDEE;PARTSTAT=ACCEPTED;CN=${icsParam(attendee.name)}:mailto:${attendee.email}`,
    `SUMMARY:${icsText(event.summary)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}

const base64 = (text: string) => {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

const encodedWord = (text: string) => `=?UTF-8?B?${base64(text)}?=`
const wrap = (text: string) => text.replace(/.{1,76}/g, '$&\r\n')

/** The whole reply mail, ready for EmailMessage. */
export function rsvpMail(input: RsvpInput): string {
  const { event, attendee } = input
  const boundary = `pintella-${input.randomId()}`
  const subject = `Accepted: ${event.summary || 'Meeting'}`
  const text = `${attendee.name} accepted and will join this meeting.\r\n`
  const headers = [
    `From: ${encodedWord(attendee.name)} <${attendee.email}>`,
    `To: <${event.organizer?.email ?? ''}>`,
    `Subject: ${encodedWord(subject)}`,
    `Date: ${new Date(input.now).toUTCString()}`,
    `Message-ID: <${input.randomId()}@${input.mailDomain}>`,
    `In-Reply-To: ${input.inReplyTo}`,
    `References: ${input.inReplyTo}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`
  ]
  return [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(base64(text)),
    `--${boundary}`,
    'Content-Type: text/calendar; charset=UTF-8; method=REPLY',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(base64(rsvpCalendar(input))),
    `--${boundary}--`,
    ''
  ].join('\r\n')
}
