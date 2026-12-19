// One past (or upcoming) meeting: what it was, the notes the colleague wrote, and the transcript.
import { useEffect, useState } from 'react'
import { Loader2, MessageSquare, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { openBotHomeTab } from '@/lib/bot-home-open'
import type { Bot } from '../../../../../shared/bot-types'
import {
  transcriptClock,
  type MeetingDetail,
  type MeetingSummary
} from '../../../../../shared/octotek/meetings'
import { MeetingSectionLabel, meetingStateText, meetingWhen, platformName } from './MeetingRow'
import { MeetingNextSteps } from './MeetingNextSteps'
import { MeetingBriefs } from './MeetingNoticed'
import type { StageLogEntry } from '../../../../../shared/octotek/meeting-demos'

/** What the colleague put on its shared screen during the call, in order. */
function ShownList({ bot, meetingId }: { bot: Bot; meetingId: string }): React.JSX.Element | null {
  const t = useTranslate()
  const locale = useIntlLocale()
  const [log, setLog] = useState<StageLogEntry[]>([])
  useEffect(() => {
    let current = true
    void window.api.orcaProfiles.meetingStage(meetingId, bot.id).then((answer) => {
      if (current && answer.ok) {
        setLog(answer.value.log)
      }
    })
    return () => {
      current = false
    }
  }, [bot.id, meetingId])
  if (log.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-1.5">
      <MeetingSectionLabel>
        {t('bots.meetings.shown', 'What {{name}} showed', { name: bot.name })}
      </MeetingSectionLabel>
      <ol className="flex flex-col gap-1 text-xs leading-relaxed">
        {log.map((entry) => (
          <li key={`${entry.at}-${entry.text}`} className="flex gap-2">
            <span className="shrink-0 font-mono text-3xs leading-5 text-muted-foreground">
              {new Date(entry.at).toLocaleTimeString(locale, {
                hour: 'numeric',
                minute: '2-digit'
              })}
            </span>
            <span>{entry.text}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function NotesList({ title, items }: { title: string; items: string[] }): React.JSX.Element | null {
  if (items.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-1.5">
      <MeetingSectionLabel>{title}</MeetingSectionLabel>
      <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed">
        {[...new Set(items)].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}

export function MeetingDetailView({
  bot,
  meeting,
  onRemoved
}: {
  bot: Bot
  meeting: MeetingSummary
  onRemoved: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const [detail, setDetail] = useState<MeetingDetail | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [pane, setPane] = useState<'notes' | 'transcript'>('notes')
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    let current = true
    void window.api.orcaProfiles.meetingDetail(meeting.id).then((answer) => {
      if (!current) {
        return
      }
      if (answer.ok) {
        setDetail(answer.value)
      } else {
        setLoadFailed(true)
      }
    })
    return () => {
      current = false
    }
  }, [meeting.id, meeting.state, meeting.hasNotes])

  const remove = () => {
    setRemoving(true)
    void window.api.orcaProfiles
      .removeMeeting(meeting.id)
      .then((answer) => {
        setRemoving(false)
        if (answer.ok) {
          toast.success(t('bots.meetings.removed', 'Meeting removed.'))
          onRemoved()
        } else {
          toast.error(t('bots.meetings.removeFailed', 'Could not remove the meeting. Try again.'))
        }
      })
      .catch(() => setRemoving(false))
  }

  const notes = detail?.notes
  const hasTranscript = Boolean(detail && detail.transcript.length > 0)
  const people = detail?.people ?? meeting.people
  const when = meetingWhen(meeting.start, locale)
  const prep = () =>
    void openBotHomeTab(bot, {
      draft: t(
        'bots.meetings.prepDraft',
        'Prep me for the call "{{title}}" ({{when}}). Check my calendar, who is coming, and anything recent in my email, Slack and Jira about it. Then give me a short brief: what it is about, who is coming, and what I should know or bring.',
        { title: meeting.title, when }
      )
    })
  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2.5">
        <h2 className="text-sm font-semibold">{meeting.title}</h2>
        <p className="text-xs text-muted-foreground">
          {when} · {platformName(meeting.platform, t)}
        </p>
        <p className="text-xs font-medium">{meetingStateText(meeting, bot.id, t)}</p>
        {people.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            {t('bots.meetings.people', 'With {{names}}', { names: people.join(', ') })}
          </p>
        ) : null}
      </header>

      {hasTranscript ? (
        <Tabs
          value={pane}
          onValueChange={(value) => setPane(value === 'transcript' ? 'transcript' : 'notes')}
        >
          <TabsList size="segmented" className="w-full">
            <TabsTrigger value="notes">{t('bots.meetings.view.notes', 'Notes')}</TabsTrigger>
            <TabsTrigger value="transcript">
              {t('bots.meetings.transcript', 'Transcript')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      ) : null}

      {pane === 'notes' || !hasTranscript ? (
        <>
          {!detail && !loadFailed ? (
            <div className="flex justify-center py-4 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
            </div>
          ) : null}
          {loadFailed ? (
            <p className="text-xs text-muted-foreground">
              {t('bots.meetings.loadFailed', 'The meeting could not be loaded. Try again later.')}
            </p>
          ) : null}

          {detail?.briefs?.length ? (
            <MeetingBriefs briefs={detail.briefs} nameOf={() => bot.name} />
          ) : meeting.state === 'scheduled' ? (
            <Button variant="outline" size="xs" className="self-start" onClick={prep}>
              <Sparkles />
              {t('bots.meetings.prep', 'Prep me for this call')}
            </Button>
          ) : null}

          {meeting.state === 'writing_notes' ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              {t('bots.meetings.writingNotes', '{{name}} is writing the notes.', {
                name: bot.name
              })}
            </p>
          ) : null}

          {notes ? (
            <>
              <section className="flex flex-col gap-1.5">
                <MeetingSectionLabel>{t('bots.meetings.summary', 'Summary')}</MeetingSectionLabel>
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{notes.summary}</p>
              </section>
              <NotesList
                title={t('bots.meetings.decisions', 'Decisions')}
                items={notes.decisions}
              />
              <NotesList
                title={t('bots.meetings.actionItems', 'Action items')}
                items={notes.actionItems.map((item) =>
                  [item.task, item.owner && `(${item.owner})`, item.due && `· ${item.due}`]
                    .filter(Boolean)
                    .join(' ')
                )}
              />
              <NotesList
                title={t('bots.meetings.openQuestions', 'Open questions')}
                items={notes.openQuestions}
              />
              {detail ? (
                <MeetingNextSteps bot={bot} meeting={detail} notes={notes} when={when} />
              ) : null}
              <div className="flex flex-col items-start gap-1.5 rounded-md border border-border px-3 py-2.5">
                <p className="text-xs text-muted-foreground">
                  {t(
                    'bots.meetings.discussHelp',
                    '{{name}} keeps these notes in its memory. Ask it about this call in chat.',
                    { name: bot.name }
                  )}
                </p>
                <Button variant="outline" size="xs" onClick={() => void openBotHomeTab(bot)}>
                  <MessageSquare />
                  {t('bots.meetings.openChat', 'Chat with {{name}}', { name: bot.name })}
                </Button>
              </div>
            </>
          ) : null}

          {meeting.state === 'scheduled' || meeting.state === 'needs_approval' ? null : (
            <ShownList bot={bot} meetingId={meeting.id} />
          )}
        </>
      ) : null}

      {pane === 'transcript' && detail ? (
        <section className="flex flex-col gap-2">
          {detail.transcript.map((line) => (
            <p key={line.seq} className="text-xs leading-relaxed">
              <span className="mr-1.5 font-mono text-3xs text-muted-foreground">
                {transcriptClock(line.start)}
              </span>
              <span className="font-medium">{line.speaker}</span>
              <span className="text-muted-foreground">: </span>
              {line.text}
            </p>
          ))}
        </section>
      ) : null}

      <Button
        variant="ghost-muted"
        size="xs"
        className="self-start"
        disabled={removing}
        onClick={remove}
      >
        <Trash2 />
        {meeting.state === 'scheduled' || meeting.state === 'needs_approval'
          ? t('bots.meetings.cancel', 'Cancel and remove')
          : t('bots.meetings.remove', 'Remove notes and transcript')}
      </Button>
    </article>
  )
}
