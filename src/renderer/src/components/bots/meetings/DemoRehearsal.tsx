// Rehearse a demo before a call: the colleague puts it on a private Stage, and the owner asks what
// a guest might ask while watching the Stage the way the call would see it.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Loader2, RotateCcw, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { motionSafeScrollBehavior } from '@/hooks/theme/usePrefersReducedMotion'
import type { Bot } from '../../../../../shared/bot-types'
import {
  rehearsalMeetingId,
  type DemoPlan,
  type RehearsalTurn,
  type StageView
} from '../../../../../shared/octotek/meeting-demos'
import { MeetingSectionLabel } from './MeetingRow'
import { demoErrorText, StageControls } from './StageControls'

export function DemoRehearsal({
  bot,
  plan,
  onBack
}: {
  bot: Bot
  plan: DemoPlan
  onBack: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const meetingId = rehearsalMeetingId(bot.id)
  const [view, setView] = useState<StageView | null>(null)
  const [turns, setTurns] = useState<RehearsalTurn[]>([])
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const fresh = useRef(true)
  const scroller = useRef<HTMLDivElement>(null)

  const start = useCallback(() => {
    fresh.current = true
    setTurns([])
    void window.api.orcaProfiles.startDemo(meetingId, bot.id, plan.id).then((answer) => {
      if (answer.ok) {
        setView(answer.value)
      } else {
        toast.error(demoErrorText(answer.error, t))
      }
    })
  }, [bot.id, meetingId, plan.id, t])
  useEffect(start, [start])

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: motionSafeScrollBehavior('smooth')
    })
  }, [turns.length, asking])

  const ask = () => {
    const text = question.trim()
    if (!text || asking) {
      return
    }
    setAsking(true)
    setQuestion('')
    setTurns((current) => [...current, { who: 'owner', text }])
    const first = fresh.current
    fresh.current = false
    void window.api.orcaProfiles
      .rehearseDemo(meetingId, bot.id, text, first)
      .then(async (answer) => {
        setAsking(false)
        if (!answer.ok) {
          toast.error(demoErrorText(answer.error, t))
          return
        }
        setTurns(answer.value.turns)
        const stage = await window.api.orcaProfiles.meetingStage(meetingId, bot.id)
        if (stage.ok) {
          setView(stage.value)
        }
      })
      .catch(() => setAsking(false))
  }

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
      <Button variant="ghost" size="xs" className="self-start" onClick={onBack}>
        <ArrowLeft />
        {t('bots.meetings.backToDemos', 'All demos')}
      </Button>
      <div className="flex flex-col gap-1">
        <MeetingSectionLabel>
          {t('bots.meetings.demos.rehearsing', 'Rehearsal')}
        </MeetingSectionLabel>
        <p className="text-[13px] font-medium">{plan.title}</p>
        <p className="text-xs text-muted-foreground">
          {t(
            'bots.meetings.demos.rehearseHelp',
            'Ask what a guest might ask. {{name}} answers and drives the screen just as it would in a call. Nobody else sees this.',
            { name: bot.name }
          )}
        </p>
      </div>
      <section className="flex shrink-0 flex-col overflow-hidden rounded-lg border border-border">
        {view ? (
          <StageControls
            name={bot.name}
            meetingId={meetingId}
            botId={bot.id}
            stage={view}
            previewUrl={view.previewUrl}
            onView={setView}
          />
        ) : (
          <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            {t('bots.meetings.demos.preparing', 'Putting the demo on the screen')}
          </div>
        )}
        <div
          ref={scroller}
          className="scrollbar-sleek flex max-h-80 min-h-24 flex-col gap-2 overflow-y-auto border-t border-border px-3 py-2.5"
          aria-live="polite"
        >
          {turns.length === 0 && !asking ? (
            <p className="text-xs text-muted-foreground">
              {t('bots.meetings.demos.rehearseEmpty', 'Try “Can you show me how this works?”')}
            </p>
          ) : null}
          {turns
            .map((turn, at) => ({ ...turn, id: `turn-${at}` }))
            .map((turn) => (
              <p key={turn.id} className="text-xs leading-relaxed">
                <span className="font-medium">
                  {turn.who === 'owner' ? t('bots.meetings.demos.you', 'You') : bot.name}
                </span>
                <span className="text-muted-foreground">: </span>
                {turn.text}
              </p>
            ))}
          {asking ? (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              {t('bots.meetings.demos.answering', '{{name}} is answering', { name: bot.name })}
            </p>
          ) : null}
        </div>
        <form
          className="flex items-center gap-1.5 border-t border-border px-2 py-2"
          onSubmit={(event) => {
            event.preventDefault()
            ask()
          }}
        >
          <Input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={t('bots.meetings.demos.askPlaceholder', 'Ask as a guest would')}
            aria-label={t('bots.meetings.demos.askLabel', 'Question for the rehearsal')}
            className="h-8 min-w-0 flex-1"
            maxLength={1000}
          />
          <Button
            type="submit"
            size="sm"
            className="h-8"
            aria-label={t('bots.meetings.demos.ask', 'Ask')}
            disabled={!question.trim() || asking}
          >
            <Send />
          </Button>
        </form>
      </section>
      <Button variant="ghost" size="xs" className="self-start" onClick={start} disabled={asking}>
        <RotateCcw />
        {t('bots.meetings.demos.restart', 'Start over')}
      </Button>
    </div>
  )
}
