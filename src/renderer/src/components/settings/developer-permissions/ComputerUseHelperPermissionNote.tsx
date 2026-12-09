import { useEffect, useState } from 'react'
import type { DeveloperPermissionId } from '../../../../../shared/app-lifecycle/permissions/developer-permissions-types'
import type {
  ComputerUsePermissionId,
  ComputerUsePermissionStatusResult
} from '../../../../../shared/computer/computer-use-permissions-types'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'

// The app's own Screen Recording and Accessibility rows say nothing about the helpers that
// actually use them: agents' terminals run as the Agents helper and app control runs as the
// Computer Use helper, each with its own macOS grant.
const HELPER_PERMISSION_BY_ROW: Partial<Record<DeveloperPermissionId, ComputerUsePermissionId>> = {
  screen: 'screenshots',
  accessibility: 'accessibility'
}

export function hasComputerUseHelperNote(id: DeveloperPermissionId): boolean {
  return HELPER_PERMISSION_BY_ROW[id] !== undefined
}

export function useComputerUseHelperPermissions(
  refreshRevision: number
): ComputerUsePermissionStatusResult | null {
  const [result, setResult] = useState<ComputerUsePermissionStatusResult | null>(null)

  useEffect(() => {
    let stale = false
    window.api.computerUsePermissions
      .getStatus()
      .then((next) => {
        if (!stale) {
          setResult(next)
        }
      })
      .catch(() => {
        if (!stale) {
          setResult(null)
        }
      })
    return () => {
      stale = true
    }
  }, [refreshRevision])

  return result
}

function openComputerUseSettings(): void {
  const store = useAppStore.getState()
  store.setSettingsSearchQuery('')
  store.openSettingsTarget({ pane: 'computer-use', repoId: null })
  store.openSettingsPage()
}

export function ComputerUseHelperPermissionNote(props: {
  id: DeveloperPermissionId
  result: ComputerUsePermissionStatusResult | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const helperPermissionId = HELPER_PERMISSION_BY_ROW[props.id]
  if (!helperPermissionId || !props.result || props.result.platform !== 'darwin') {
    return null
  }
  const helperStatus = props.result.helperUnavailableReason
    ? null
    : props.result.permissions.find((permission) => permission.id === helperPermissionId)?.status
  const granted = helperStatus === 'granted'

  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p>
        {t(
          'auto.components.settings.DeveloperPermissionsPane.computerUseHelperStatus',
          'Computer Use helper (agents controlling apps): '
        )}
        <span className={granted ? 'text-emerald-700 dark:text-emerald-300' : 'text-destructive'}>
          {granted
            ? t('auto.components.settings.DeveloperPermissionsPane.statusGranted', 'Granted')
            : t(
                'auto.components.settings.DeveloperPermissionsPane.computerUseHelperNotGranted',
                'Not granted'
              )}
        </span>
        {!granted && (
          <Button
            variant="link"
            size="sm"
            className="h-auto px-1.5 py-0 text-xs"
            onClick={openComputerUseSettings}
          >
            {t(
              'auto.components.settings.DeveloperPermissionsPane.openComputerUseSettings',
              'Set up Computer Use'
            )}
          </Button>
        )}
      </p>
      <p>
        {t(
          'auto.components.settings.DeveloperPermissionsPane.agentsHelperNote',
          'Agent terminals use the "OctoTEK Agents" entry in System Settings (older builds call it "Orca Agents"). The app status above only covers OctoTEK itself. After changing a switch, quit and reopen OctoTEK.'
        )}
      </p>
    </div>
  )
}
