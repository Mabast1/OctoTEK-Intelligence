import { useMemo } from 'react'
import type { AppState } from '@/store/types'
import { isWindowsUserAgent } from '@/app-shell/platform/user-agent-platform'
import {
  shouldSkipIntegrationsStep,
  shouldSkipWindowsTerminalStep
} from '@/components/onboarding/onboarding-flow-state'
import { useWorkModePolicy } from './use-work-mode-policy'

/** Which welcome pages to skip: Simple mode drops developer setup and always uses Chat. */
export function useOnboardingStepSkips(preflightStatus: AppState['preflightStatus']): {
  skipIntegrations: boolean
  skipWindowsTerminal: boolean
  skipAgentSurface: boolean
} {
  const workMode = useWorkModePolicy()
  const skipIntegrations =
    !workMode.showDeveloperSetupSteps || shouldSkipIntegrationsStep(preflightStatus)
  const skipWindowsTerminal =
    !workMode.showDeveloperSetupSteps || shouldSkipWindowsTerminalStep(isWindowsUserAgent())
  const skipAgentSurface = !workMode.askAgentSurface
  return useMemo(
    () => ({ skipIntegrations, skipWindowsTerminal, skipAgentSurface }),
    [skipIntegrations, skipWindowsTerminal, skipAgentSurface]
  )
}
