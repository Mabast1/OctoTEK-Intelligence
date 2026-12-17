// How a colleague sounds in calls: whether it answers out loud when spoken to, and in which voice,
// with a sample of that voice saying hello in its own name.
import { useEffect, useRef, useState } from 'react'
import { Loader2, Play, Square } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { Bot } from '../../../../../shared/bot-types'
import {
  defaultMeetingVoice,
  isAnswersMode,
  isMeetingVoiceId,
  isSpeakingMode,
  type AnswersMode,
  MEETING_VOICES,
  type ColleagueMeetingsStatus,
  type MeetingVoiceKey
} from '../../../../../shared/octotek/meetings'
import { MeetingSectionLabel } from './MeetingRow'

function voiceLabel(key: MeetingVoiceKey, t: Translate): string {
  switch (key) {
    case 'friendly_us_f':
      return t('bots.meetings.voices.friendly_us_f', 'Friendly · American woman')
    case 'friendly_us_m':
      return t('bots.meetings.voices.friendly_us_m', 'Friendly · American man')
    case 'upbeat_us_f':
      return t('bots.meetings.voices.upbeat_us_f', 'Upbeat · American woman')
    case 'easygoing_us_m':
      return t('bots.meetings.voices.easygoing_us_m', 'Easygoing · American man')
    case 'expressive_us_f':
      return t('bots.meetings.voices.expressive_us_f', 'Expressive · American woman')
    case 'casual_us_m':
      return t('bots.meetings.voices.casual_us_m', 'Casual · American man')
    case 'soft_us_f':
      return t('bots.meetings.voices.soft_us_f', 'Soft · American woman')
    case 'clear_us_m':
      return t('bots.meetings.voices.clear_us_m', 'Clear · American man')
    case 'warm_uk_f':
      return t('bots.meetings.voices.warm_uk_f', 'Warm · British woman')
    case 'warm_uk_m':
      return t('bots.meetings.voices.warm_uk_m', 'Warm · British man')
    case 'confident_uk_f':
      return t('bots.meetings.voices.confident_uk_f', 'Confident · British woman')
    case 'natural_au_m':
      return t('bots.meetings.voices.natural_au_m', 'Natural · Australian man')
  }
}

export function MeetingVoiceSettings({
  bot,
  status,
  onStatus
}: {
  bot: Bot
  status: Extract<ColleagueMeetingsStatus, { available: true }>
  onStatus: (status: ColleagueMeetingsStatus) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [saving, setSaving] = useState(false)
  const [sample, setSample] = useState<'idle' | 'loading' | 'playing'>('idle')
  const player = useRef<HTMLAudioElement | null>(null)
  const voiceId = status.voiceId ?? defaultMeetingVoice(bot.id)
  const speaks = status.speaking === 'addressed'

  useEffect(
    () => () => {
      player.current?.pause()
    },
    []
  )

  const save = (settings: {
    voiceId?: string
    speaking?: 'addressed' | 'off'
    answers?: AnswersMode
  }) => {
    setSaving(true)
    void window.api.orcaProfiles
      .saveColleagueMeetings(bot.id, settings)
      .then((next) => {
        setSaving(false)
        onStatus(next)
      })
      .catch(() => setSaving(false))
  }

  const stop = () => {
    player.current?.pause()
    player.current = null
    setSample('idle')
  }

  const play = () => {
    if (sample !== 'idle') {
      stop()
      return
    }
    setSample('loading')
    void window.api.orcaProfiles
      .previewMeetingVoice(voiceId, bot.name)
      .then((answer) => {
        if (!answer.ok) {
          setSample('idle')
          toast.error(
            answer.error === 'voice_not_configured' || answer.error === 'failed'
              ? t('bots.meetings.voiceUnavailable', 'Voices aren’t available yet. Try again later.')
              : t('bots.meetings.error.failed', 'Something went wrong. Try again.')
          )
          return
        }
        const audio = new Audio(`data:audio/mpeg;base64,${answer.value}`)
        player.current = audio
        audio.onended = () => setSample('idle')
        setSample('playing')
        void audio.play().catch(() => setSample('idle'))
      })
      .catch(() => setSample('idle'))
  }

  return (
    <section className="flex flex-col gap-2">
      <MeetingSectionLabel>{t('bots.meetings.voiceTitle', 'Voice in calls')}</MeetingSectionLabel>
      <p className="text-xs text-muted-foreground">
        {t(
          'bots.meetings.voiceHelp',
          'Say “{{name}}, what did we decide?” and {{name}} answers out loud, then follows the conversation without its name. It can look things up while you wait, on the web or with its own tools on this computer. Talk over it or say “{{name}}, stop” and it stops.',
          { name: bot.name }
        )}
      </p>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs">{t('bots.meetings.speaksWhen', 'Speaks in calls')}</span>
        <Select
          value={status.speaking}
          onValueChange={(value) => {
            if (isSpeakingMode(value)) {
              save({ speaking: value })
            }
          }}
          disabled={saving}
        >
          <SelectTrigger size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="addressed">
              {t('bots.meetings.speaksMode.addressed', 'When someone says its name')}
            </SelectItem>
            <SelectItem value="off">
              {t('bots.meetings.speaksMode.off', 'Never, only takes notes')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs">{t('bots.meetings.answersWho', 'Answers')}</span>
        <Select
          value={status.answers}
          onValueChange={(value) => {
            if (isAnswersMode(value)) {
              save({ answers: value })
            }
          }}
          disabled={saving || !speaks}
        >
          <SelectTrigger size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="owner">{t('bots.meetings.answersMode.owner', 'Only me')}</SelectItem>
            <SelectItem value="anyone">
              {t('bots.meetings.answersMode.anyone', 'Anyone in the call')}
            </SelectItem>
          </SelectContent>
        </Select>
        {status.answers === 'owner' && speaks ? (
          <p className="text-xs text-muted-foreground">
            {t(
              'bots.meetings.answersOwnerHelp',
              'It knows you by your name in the call. If it shows up differently, tap “This is me” on the live call.'
            )}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs">{t('bots.meetings.voice', 'Voice')}</span>
        <div className="flex items-center gap-1">
          <Select
            value={voiceId}
            onValueChange={(value) => {
              if (isMeetingVoiceId(value)) {
                stop()
                save({ voiceId: value })
              }
            }}
            disabled={saving || !speaks}
          >
            <SelectTrigger size="sm" className="min-w-0 flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEETING_VOICES.map((voice) => (
                <SelectItem key={voice.id} value={voice.id}>
                  {voiceLabel(voice.key, t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="xs"
            disabled={!speaks}
            aria-label={
              sample === 'idle'
                ? t('bots.meetings.voicePlay', 'Hear this voice')
                : t('bots.meetings.voiceStop', 'Stop')
            }
            onClick={play}
          >
            {sample === 'loading' ? (
              <Loader2 className="animate-spin" />
            ) : sample === 'playing' ? (
              <Square />
            ) : (
              <Play />
            )}
            {t('bots.meetings.voiceSample', 'Hear it')}
          </Button>
        </div>
      </div>
    </section>
  )
}
