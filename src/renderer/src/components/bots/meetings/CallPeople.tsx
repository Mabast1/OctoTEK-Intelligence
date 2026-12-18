// Who is in a call, so the owner can point themselves out when the call shows them under another
// name (a phone, a meeting room). Their colleagues answer only them, and remember that name.
import { useState } from 'react'
import { Check } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type { MeetingSummary } from '../../../../../shared/octotek/meetings'
import { joinErrorText } from './BotMeetingsPanel'

export function CallPeople({
  meeting,
  people,
  onChanged
}: {
  meeting: MeetingSummary
  people: string[]
  onChanged: (meeting: MeetingSummary) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const [busy, setBusy] = useState<string | null>(null)
  if (people.length === 0) {
    return null
  }
  const mine = new Set(meeting.ownerSpeakers ?? [])

  const claim = (speaker: string) => {
    setBusy(speaker)
    void window.api.orcaProfiles
      .claimMeetingOwner(meeting.id, speaker, !mine.has(speaker))
      .then((answer) => {
        setBusy(null)
        if (answer.ok) {
          onChanged(answer.value)
        } else {
          toast.error(joinErrorText(answer.error, t))
        }
      })
      .catch(() => setBusy(null))
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border px-3 py-2">
      <span className="mr-1 text-xs text-muted-foreground">
        {t('bots.meetings.inCall', 'In the call')}
      </span>
      {people.map((person) => {
        const isMe = mine.has(person)
        return (
          <Button
            key={person}
            variant={isMe ? 'secondary' : 'ghost'}
            size="xs"
            disabled={busy !== null}
            title={
              isMe
                ? t('bots.meetings.notMe', 'Tap if this isn’t you')
                : t('bots.meetings.thisIsMe', 'This is me')
            }
            aria-pressed={isMe}
            onClick={() => claim(person)}
          >
            {isMe ? <Check /> : null}
            {isMe ? t('bots.meetings.personIsMe', '{{name}} (me)', { name: person }) : person}
          </Button>
        )
      })}
    </div>
  )
}
