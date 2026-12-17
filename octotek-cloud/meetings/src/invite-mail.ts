// An email sent to a colleague's address: the calendar invite inside it, or, for a forwarded
// invite without one, the meeting link and subject from its text.
import PostalMime from 'postal-mime'
import { parseCalendar, type CalendarInvite } from './ics'
import { findMeetingLink, type MeetingLink } from './meeting-links'

export type InviteMail = {
  from: string
  fromName?: string
  subject: string
  messageId?: string
  calendar: CalendarInvite | null
  /** A meeting link from the text, used when there is no calendar file. */
  link: MeetingLink | null
}

export async function readInviteMail(
  raw: ArrayBuffer | Uint8Array | string,
  defaultZone: string
): Promise<InviteMail> {
  const email = await PostalMime.parse(raw)
  const calendars: string[] = []
  for (const attachment of email.attachments ?? []) {
    const type = attachment.mimeType?.toLowerCase() ?? ''
    const name = attachment.filename?.toLowerCase() ?? ''
    if (type.startsWith('text/calendar') || type === 'application/ics' || name.endsWith('.ics')) {
      calendars.push(
        typeof attachment.content === 'string'
          ? attachment.content
          : new TextDecoder().decode(attachment.content)
      )
    }
  }
  let calendar: CalendarInvite | null = null
  for (const text of calendars) {
    const parsed = parseCalendar(text, defaultZone)
    if (
      parsed.events.length > 0 &&
      (calendar === null || parsed.method === 'REQUEST' || parsed.method === 'CANCEL')
    ) {
      calendar = parsed
    }
  }
  const body = [email.text ?? '', email.html ?? ''].join('\n')
  return {
    from: (email.from?.address ?? '').toLowerCase(),
    ...(email.from?.name ? { fromName: email.from.name } : {}),
    subject: email.subject ?? '',
    ...(email.messageId ? { messageId: email.messageId } : {}),
    calendar,
    link: findMeetingLink(body)
  }
}
