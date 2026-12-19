// The screen a colleague shares (its Stage): which part is up, and buttons to step through it,
// pause it, stop it, or watch it outside the call. Used live in a call and while rehearsing.
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, Pause, Play, Square } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type {
  StageAction,
  StageLiveState,
  StageSceneSummary,
  StageView
} from '../../../../../shared/octotek/meeting-demos'

export function demoErrorText(error: string, t: Translate): string {
  switch (error) {
    case 'signed_out':
      return t('bots.meetings.error.signedOut', 'Sign in to Pintella™ first.')
    case 'offline':
      return t(
        'bots.meetings.error.offline',
        'Meetings could not be reached. Check your connection.'
      )
    case 'no_such_demo':
      return t('bots.meetings.demos.error.gone', 'That demo is no longer there.')
    case 'invalid_url':
      return t('bots.meetings.demos.error.url', 'The start link must be a full https:// address.')
    case 'title_required':
      return t('bots.meetings.demos.error.title', 'Give the demo a name.')
    case 'nothing_to_show':
      return t(
        'bots.meetings.demos.error.empty',
        'Add a start link or an opening slide so there is something to show.'
      )
    case 'too_many_plans':
      return t('bots.meetings.demos.error.tooMany', 'A colleague can keep up to 20 demos.')
    case 'stage_empty':
      return t('bots.meetings.demos.error.stageEmpty', 'Nothing is on the screen yet.')
    case 'no_reply_model':
    case 'rehearsal_failed':
      return t(
        'bots.meetings.demos.error.rehearse',
        'The colleague could not answer just now. Try again in a moment.'
      )
    default:
      return t('bots.meetings.error.failed', 'Something went wrong. Try again.')
  }
}

export function sceneLabel(scene: StageSceneSummary | undefined, t: Translate): string {
  if (!scene) {
    return ''
  }
  if (scene.title) {
    return scene.title
  }
  switch (scene.kind) {
    case 'browser':
      return t('bots.meetings.stage.kind.browser', 'Browser tab')
    case 'code':
      return t('bots.meetings.stage.kind.code', 'Code')
    case 'bullets':
      return t('bots.meetings.stage.kind.bullets', 'Key points')
    case 'diagram':
      return t('bots.meetings.stage.kind.diagram', 'Diagram')
    case 'image':
      return t('bots.meetings.stage.kind.image', 'Picture')
    default:
      return t('bots.meetings.stage.kind.slide', 'Slide')
  }
}

function sharingText(stage: StageLiveState, name: string, t: Translate): string {
  if (stage.paused) {
    return t('bots.meetings.stage.paused', 'Paused. {{name}} holds this screen.', { name })
  }
  switch (stage.sharing) {
    case 'on':
      return t('bots.meetings.stage.on', '{{name}} is sharing its screen', { name })
    case 'starting':
      return t('bots.meetings.stage.starting', '{{name}} is starting to share', { name })
    case 'failed':
      return stage.problem
        ? stage.problem
        : t('bots.meetings.stage.failed', 'Sharing did not start in this call.')
    case 'off':
      return t('bots.meetings.stage.ready', 'Ready on {{name}}’s screen', { name })
  }
}

export function StageControls({
  name,
  meetingId,
  botId,
  stage,
  previewUrl,
  onView
}: {
  name: string
  meetingId: string
  botId: string
  stage: StageLiveState
  previewUrl: string | null
  onView: (view: StageView) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const [busy, setBusy] = useState(false)
  const count = stage.scenes.length
  if (count === 0) {
    return null
  }
  const index = Math.min(stage.index, count - 1)
  const act = (action: StageAction) => {
    setBusy(true)
    void window.api.orcaProfiles
      .meetingStageControl(meetingId, botId, action)
      .then((answer) => {
        setBusy(false)
        if (answer.ok) {
          onView(answer.value)
        } else {
          toast.error(demoErrorText(answer.error, t))
        }
      })
      .catch(() => setBusy(false))
  }
  const live = stage.sharing === 'on' || stage.sharing === 'starting'
  return (
    <div className="flex flex-col gap-2 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`size-1.5 shrink-0 rounded-full ${live && !stage.paused ? 'bg-[var(--octotek-pink)] motion-safe:animate-pulse' : 'bg-muted-foreground'}`}
        />
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {sharingText(stage, name, t)}
        </p>
        {previewUrl ? (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => void window.api.orcaProfiles.openStagePreview(previewUrl)}
          >
            <Eye />
            {t('bots.meetings.stage.watch', 'Watch')}
          </Button>
        ) : null}
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="xs"
          aria-label={t('bots.meetings.stage.back', 'Back')}
          disabled={busy || index === 0}
          onClick={() => act({ action: 'go', index: index - 1 })}
        >
          <ChevronLeft />
        </Button>
        <p className="min-w-0 flex-1 truncate text-center text-xs">
          <span className="font-medium">{sceneLabel(stage.scenes[index], t)}</span>
          <span className="ml-1.5 text-muted-foreground tabular-nums">
            {t('bots.meetings.stage.position', '{{at}} of {{count}}', {
              at: index + 1,
              count
            })}
          </span>
        </p>
        <Button
          variant="outline"
          size="xs"
          aria-label={t('bots.meetings.stage.next', 'Next')}
          disabled={busy || index >= count - 1}
          onClick={() => act({ action: 'go', index: index + 1 })}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="flex gap-1.5">
        {stage.paused ? (
          <Button
            variant="outline"
            size="xs"
            disabled={busy}
            onClick={() => act({ action: 'resume' })}
          >
            <Play />
            {t('bots.meetings.stage.resume', 'Resume')}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="xs"
            disabled={busy}
            onClick={() => act({ action: 'pause' })}
          >
            <Pause />
            {t('bots.meetings.stage.pause', 'Pause')}
          </Button>
        )}
        <Button variant="ghost" size="xs" disabled={busy} onClick={() => act({ action: 'stop' })}>
          <Square />
          {live
            ? t('bots.meetings.stage.stop', 'Stop sharing')
            : t('bots.meetings.stage.clear', 'Clear the screen')}
        </Button>
      </div>
    </div>
  )
}
