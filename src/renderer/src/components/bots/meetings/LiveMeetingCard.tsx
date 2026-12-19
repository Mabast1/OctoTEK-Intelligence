// A call the colleague is in (or getting into): where it stands, who is talking, and the transcript
// as it is written, newest at the bottom.
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { useEffect, useRef, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { motionSafeScrollBehavior } from '@/hooks/theme/usePrefersReducedMotion'
import type { Bot } from '../../../../../shared/bot-types'
import { transcriptClock, type MeetingSummary } from '../../../../../shared/octotek/meetings'
import { meetingStateText, platformName } from './MeetingRow'
import type { LiveTranscript } from './use-colleague-meetings'
import { joinErrorText } from './meeting-errors'
import { CallPeople } from './CallPeople'
import { MeetingNoticed } from './MeetingNoticed'
import { LiveStage } from './LiveStage'

export function LiveMeetingCard({
  bot,
  meeting,
  live,
  onChanged
}: {
  bot: Bot
  meeting: MeetingSummary
  live: LiveTranscript | undefined
  onChanged: (meeting: MeetingSummary) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [leaving, setLeaving] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const lines = live?.lines ?? []
  const inCall = meeting.state === 'in_call'
  const noticed = live?.noticed ?? null
  const noticedCount = noticed
    ? noticed.decisions.length + noticed.actionItems.length + noticed.openQuestions.length
    : 0
  const [pane, setPane] = useState<'transcript' | 'noticed'>('transcript')
  const showNoticed = pane === 'noticed' && noticedCount > 0

  useEffect(() => {
    const element = scroller.current
    if (element && element.scrollHeight - element.scrollTop - element.clientHeight < 80) {
      element.scrollTo({ top: element.scrollHeight, behavior: motionSafeScrollBehavior('smooth') })
    }
  }, [lines.length, live?.partial?.text])

  useEffect(() => {
    if (!showNoticed) {
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
    }
  }, [showNoticed])

  const leave = () => {
    setLeaving(true)
    void window.api.orcaProfiles
      .leaveMeeting(meeting.id, bot.id)
      .then((answer) => {
        setLeaving(false)
        if (answer.ok) {
          onChanged(answer.value)
        } else {
          toast.error(joinErrorText(answer.error, t))
        }
      })
      .catch(() => setLeaving(false))
  }

  return (
    <section className="flex shrink-0 flex-col overflow-hidden rounded-lg border border-border">
      <header className="flex items-start gap-2 border-b border-border px-3 py-2.5">
        <span
          aria-hidden
          className={`mt-1.5 size-2 shrink-0 rounded-full ${inCall ? 'bg-[var(--octotek-pink)] motion-safe:animate-pulse' : 'bg-muted-foreground'}`}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium">{meeting.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {platformName(meeting.platform, t)} · {meetingStateText(meeting, bot.id, t)}
          </p>
          {live && live.voice !== 'idle' ? (
            <p className="truncate text-xs text-foreground">
              {live.voice === 'thinking'
                ? t('bots.meetings.voiceThinking', '{{name}} is thinking of an answer', {
                    name: bot.name
                  })
                : live.voice === 'checking'
                  ? t(
                      'bots.meetings.voiceChecking',
                      '{{name}} is looking that up on this computer',
                      {
                        name: bot.name
                      }
                    )
                  : t('bots.meetings.voiceSpeaking', '{{name}} is answering out loud', {
                      name: bot.name
                    })}
            </p>
          ) : live?.speaking.length ? (
            <p className="truncate text-xs text-muted-foreground">
              {t('bots.meetings.speaking', 'Speaking: {{names}}', {
                names: live.speaking.join(', ')
              })}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="xs"
            aria-label={t('bots.meetings.openCall', 'Open the call')}
            onClick={() => openAppHttpLink(meeting.url, { destination: 'system' })}
          >
            <ExternalLink />
          </Button>
          <Button variant="outline" size="xs" disabled={leaving} onClick={leave}>
            {t('bots.meetings.leave', 'Leave')}
          </Button>
        </div>
      </header>
      {inCall ? (
        <CallPeople
          meeting={meeting}
          people={live?.people ?? meeting.people}
          onChanged={onChanged}
        />
      ) : null}
      {inCall ? <LiveStage bot={bot} meetingId={meeting.id} live={live?.stage ?? null} /> : null}
      {noticedCount > 0 ? (
        <div className="border-b border-border px-3 py-2">
          <Tabs
            value={pane}
            onValueChange={(value) => setPane(value === 'noticed' ? 'noticed' : 'transcript')}
          >
            <TabsList size="segmented" className="w-full">
              <TabsTrigger value="transcript">
                {t('bots.meetings.transcript', 'Transcript')}
              </TabsTrigger>
              <TabsTrigger value="noticed">
                {t('bots.meetings.view.noticed', 'Noticed ({{count}})', { count: noticedCount })}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      ) : null}
      {showNoticed ? <MeetingNoticed name={bot.name} noticed={noticed} /> : null}
      <div
        ref={scroller}
        className={`scrollbar-sleek flex max-h-72 min-h-24 flex-col gap-2 overflow-y-auto px-3 py-2.5 ${showNoticed ? 'hidden' : ''}`}
        aria-live="polite"
        aria-label={t('bots.meetings.liveTranscript', 'Live transcript')}
      >
        {lines.length === 0 && !live?.partial ? (
          <p className="text-xs text-muted-foreground">
            {inCall
              ? t('bots.meetings.listening', 'Listening. The transcript appears as people talk.')
              : t('bots.meetings.transcriptSoon', 'The transcript starts once {{name}} is in.', {
                  name: bot.name
                })}
          </p>
        ) : null}
        {lines.map((line) => (
          <p key={line.seq} className="text-xs leading-relaxed">
            <span className="mr-1.5 font-mono text-3xs text-muted-foreground">
              {transcriptClock(line.start)}
            </span>
            <span className="font-medium">{line.speaker}</span>
            <span className="text-muted-foreground">: </span>
            {line.text}
          </p>
        ))}
        {live?.partial ? (
          <p className="text-xs leading-relaxed text-muted-foreground italic">
            <span className="font-medium not-italic">{live.partial.speaker}</span>:{' '}
            {live.partial.text}
          </p>
        ) : null}
      </div>
    </section>
  )
}
