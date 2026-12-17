// One meeting in a colleague's list, and the words for where its colleague is.
import { ChevronRight } from 'lucide-react'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import type { Bot } from '../../../../../shared/bot-types'
import {
  attendanceOf,
  type MeetingPlatform,
  type MeetingSummary
} from '../../../../../shared/octotek/meetings'

export function MeetingSectionLabel({
  children
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <h3 className="px-0.5 text-2xs font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
    </h3>
  )
}

export function platformName(platform: MeetingPlatform, t: Translate): string {
  switch (platform) {
    case 'zoom':
      return t('bots.meetings.platform.zoom', 'Zoom')
    case 'google_meet':
      return t('bots.meetings.platform.meet', 'Google Meet')
    case 'microsoft_teams':
      return t('bots.meetings.platform.teams', 'Microsoft Teams')
  }
}

/** Where the meeting stands, from this colleague's side. */
export function meetingStateText(meeting: MeetingSummary, botId: string, t: Translate): string {
  const own = attendanceOf(meeting, botId)
  switch (meeting.state) {
    case 'needs_approval':
      return t('bots.meetings.state.approval', 'Waiting for your OK')
    case 'scheduled':
      return t('bots.meetings.state.scheduled', 'Will join on time')
    case 'joining':
      return t('bots.meetings.state.joining', 'Joining')
    case 'waiting_room':
      return t('bots.meetings.state.waiting', 'In the waiting room')
    case 'in_call':
      return t('bots.meetings.state.inCall', 'Taking notes')
    case 'writing_notes':
      return t('bots.meetings.state.writing', 'Writing notes')
    case 'ready':
      return meeting.hasNotes
        ? t('bots.meetings.state.notes', 'Notes ready')
        : t('bots.meetings.state.ended', 'Ended')
    case 'cancelled':
      return own?.detail || meeting.problem || t('bots.meetings.state.cancelled', 'Cancelled')
    case 'failed':
      return own?.detail || meeting.problem || t('bots.meetings.state.failed', 'Could not join')
  }
}

export function meetingWhen(start: number, locale: string): string {
  const date = new Date(start)
  const sameDay = date.toDateString() === new Date().toDateString()
  return sameDay
    ? date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
}

export function MeetingRow({
  bot,
  meeting,
  onOpen
}: {
  bot: Bot
  meeting: MeetingSummary
  onOpen: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const failed = meeting.state === 'failed'
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px]">{meeting.title}</span>
        <span className="block text-xs text-muted-foreground">
          {meetingWhen(meeting.start, locale)} ·{' '}
          <span className={failed ? 'text-destructive' : undefined}>
            {meetingStateText(meeting, bot.id, t)}
          </span>
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100" />
    </button>
  )
}
