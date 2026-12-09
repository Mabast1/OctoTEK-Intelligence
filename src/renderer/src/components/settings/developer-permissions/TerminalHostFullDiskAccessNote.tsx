import type { DeveloperPermissionStatus } from '../../../../../shared/app-lifecycle/permissions/developer-permissions-types'
import { useTranslate } from '@/i18n/use-translate'
import { developerPermissionStatusLabel } from './developer-permission-status'

export function TerminalHostFullDiskAccessNote(props: {
  status: DeveloperPermissionStatus | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!props.status) {
    return null
  }
  return (
    <p className="text-xs text-muted-foreground">
      {t(
        'auto.components.settings.DeveloperPermissionsPane.terminalHostStatus',
        'Terminal hosts: '
      )}
      {developerPermissionStatusLabel('full-disk-access', props.status, t)}
      {props.status !== 'granted' && (
        <>
          {' '}
          {t(
            'auto.components.settings.DeveloperPermissionsPane.terminalHostRecovery',
            'If a terminal cannot read protected files, save its work and close it in Terminal → Manage Sessions. Restart the daemon if new terminals are also affected; restarting closes its current terminals.'
          )}
        </>
      )}
    </p>
  )
}
