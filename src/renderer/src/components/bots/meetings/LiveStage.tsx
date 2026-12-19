// The screen a colleague shares in a call, on its live card: step through it, pause or stop it, or
// put one of its prepared demos up when nothing is shown yet.
import { useEffect, useState } from 'react'
import { Presentation } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { Bot } from '../../../../../shared/bot-types'
import type {
  DemoPlan,
  StageLiveState,
  StageView
} from '../../../../../shared/octotek/meeting-demos'
import { demoErrorText, StageControls } from './StageControls'

export function LiveStage({
  bot,
  meetingId,
  live
}: {
  bot: Bot
  meetingId: string
  live: StageLiveState | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const [stage, setStage] = useState<StageLiveState | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [plans, setPlans] = useState<DemoPlan[]>([])
  const [starting, setStarting] = useState(false)

  const setView = (view: StageView) => {
    setStage(view)
    setPreviewUrl(view.previewUrl)
  }
  useEffect(() => {
    const api = window.api.orcaProfiles
    void api.meetingStage(meetingId, bot.id).then((answer) => {
      if (answer.ok) {
        setStage((current) => current ?? answer.value)
        setPreviewUrl(answer.value.previewUrl)
      }
    })
    void api.demoPlans(bot.id).then((answer) => answer.ok && setPlans(answer.value))
  }, [bot.id, meetingId])

  useEffect(() => {
    if (live) {
      setStage(live)
    }
  }, [live])

  if (stage && stage.scenes.length > 0) {
    return (
      <div className="border-b border-border">
        <StageControls
          name={bot.name}
          meetingId={meetingId}
          botId={bot.id}
          stage={stage}
          previewUrl={previewUrl}
          onView={setView}
        />
      </div>
    )
  }
  if (plans.length === 0) {
    return null
  }
  const start = (planId: string) => {
    setStarting(true)
    void window.api.orcaProfiles
      .startDemo(meetingId, bot.id, planId)
      .then((answer) => {
        setStarting(false)
        if (answer.ok) {
          setView(answer.value)
        } else {
          toast.error(demoErrorText(answer.error, t))
        }
      })
      .catch(() => setStarting(false))
  }
  return (
    <div className="flex items-center gap-2 border-b border-border px-3 py-2">
      <Presentation className="size-3.5 shrink-0 text-muted-foreground" />
      <Select value="" onValueChange={start} disabled={starting}>
        <SelectTrigger size="sm" className="min-w-0 flex-1">
          <SelectValue placeholder={t('bots.meetings.stage.startDemo', 'Start a demo')} />
        </SelectTrigger>
        <SelectContent>
          {plans.map((plan) => (
            <SelectItem key={plan.id} value={plan.id}>
              {plan.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
