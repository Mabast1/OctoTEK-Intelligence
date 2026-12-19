// The owner's switch to wipe their meetings from the cloud: every call, transcript, brief and note,
// for all their colleagues. Colleagues, their addresses and settings stay.
import { useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'

export function MeetingDataControls({ onRemoved }: { onRemoved: () => void }): React.JSX.Element {
  const t = useTranslate()
  const [asking, setAsking] = useState(false)
  const [removing, setRemoving] = useState(false)

  const removeAll = () => {
    setRemoving(true)
    void window.api.orcaProfiles
      .removeAllMeetings()
      .then((answer) => {
        setRemoving(false)
        setAsking(false)
        if (answer.ok) {
          toast.success(
            t('bots.meetings.removedAll', 'Meetings deleted from the cloud: {{count}}.', {
              count: answer.value
            })
          )
          onRemoved()
        } else {
          toast.error(t('bots.meetings.removeAllFailed', 'Could not delete. Try again.'))
        }
      })
      .catch(() => setRemoving(false))
  }

  if (!asking) {
    return (
      <Button
        variant="ghost-muted"
        size="xs"
        className="self-start"
        onClick={() => setAsking(true)}
      >
        <Trash2 />
        {t('bots.meetings.removeAll', 'Delete all my meeting data')}
      </Button>
    )
  }
  return (
    <div className="flex flex-col gap-2 rounded-md border border-destructive/40 px-3 py-2.5">
      <p className="text-xs leading-relaxed">
        {t(
          'bots.meetings.removeAllWarning',
          'This deletes every meeting, transcript, brief and note in the cloud for all your colleagues, and cancels calls they are booked into. It cannot be undone. Notes already saved in a colleague’s memory stay there.'
        )}
      </p>
      <div className="flex gap-1.5">
        <Button variant="destructive" size="xs" disabled={removing} onClick={removeAll}>
          {removing ? <Loader2 className="animate-spin" /> : <Trash2 />}
          {t('bots.meetings.removeAllConfirm', 'Delete everything')}
        </Button>
        <Button variant="ghost" size="xs" disabled={removing} onClick={() => setAsking(false)}>
          {t('bots.meetings.removeAllKeep', 'Keep it')}
        </Button>
      </div>
    </div>
  )
}
