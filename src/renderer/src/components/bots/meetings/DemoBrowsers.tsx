// The browsers on this account a colleague can present from in calls, and connecting another.
import { useState } from 'react'
import { Globe, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type { ConnectedBrowser } from '../../../../../shared/octotek/meeting-demos'
import { demoErrorText } from './StageControls'

export function BrowserList({
  browsers,
  onChanged
}: {
  browsers: ConnectedBrowser[] | null
  onChanged: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState(false)
  const connect = () => {
    setBusy(true)
    void window.api.orcaProfiles
      .connectMeetingBrowser()
      .then((answer) => {
        setBusy(false)
        if (answer.ok) {
          toast.success(
            t(
              'bots.meetings.demos.connecting',
              'Finish in your browser. It connects once the Pintella™ demos extension is added.'
            )
          )
        } else {
          toast.error(demoErrorText(answer.error, t))
        }
      })
      .catch(() => setBusy(false))
  }
  const remove = (device: string) => {
    void window.api.orcaProfiles.removeMeetingBrowser(device).then((answer) => {
      if (answer.ok) {
        onChanged()
      } else {
        toast.error(demoErrorText(answer.error, t))
      }
    })
  }
  return (
    <div className="flex flex-col gap-1 rounded-md bg-muted/40 px-2.5 py-2">
      {browsers?.length ? (
        browsers.map((browser) => (
          <div key={browser.device} className="flex items-center gap-2">
            <Globe className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-xs">{browser.name}</span>
            <span className="text-2xs text-muted-foreground">
              {browser.online
                ? t('bots.meetings.demos.online', 'Ready')
                : t('bots.meetings.demos.offline', 'Closed')}
            </span>
            <Button
              variant="ghost"
              size="xs"
              aria-label={t('bots.meetings.demos.removeBrowser', 'Disconnect this browser')}
              onClick={() => remove(browser.device)}
            >
              <X />
            </Button>
          </div>
        ))
      ) : (
        <p className="text-xs text-muted-foreground">
          {t(
            'bots.meetings.demos.noBrowser',
            'No browser connected. Colleagues can still show slides, code and diagrams.'
          )}
        </p>
      )}
      <Button variant="outline" size="xs" className="self-start" disabled={busy} onClick={connect}>
        {busy ? <Loader2 className="animate-spin" /> : <Globe />}
        {t('bots.meetings.demos.connect', 'Connect a browser')}
      </Button>
    </div>
  )
}
