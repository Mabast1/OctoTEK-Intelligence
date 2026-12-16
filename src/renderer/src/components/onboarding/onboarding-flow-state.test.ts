import { expect, it } from 'vitest'
import {
  isSkippedStepIndex,
  prepareSkippedOnboardingPreferences,
  resolveStepIndex
} from './onboarding-flow-state'
import { STEPS } from './use-onboarding-flow-types'

it("shows a settings write failure without Electron's IPC wrapper", async () => {
  const errors: (string | null)[] = []
  const applied = await prepareSkippedOnboardingPreferences({
    currentStepId: 'theme',
    lookBeforePreview: null,
    settingsTheme: 'dark',
    selectedAgent: null,
    agentSurface: 'terminal',
    settings: null,
    setTheme: () => {},
    applyTheme: () => {},
    updateSettings: async () => {
      throw new Error("Error invoking remote method 'settings:update': Error: EACCES")
    },
    setError: (message) => errors.push(message)
  })

  expect(applied).toBe(false)
  expect(errors).toEqual(['EACCES'])
})

it('never lands on a skipped Chat or Terminal page when simple mode skips it', () => {
  const simple = { skipIntegrations: true, skipWindowsTerminal: true, skipAgentSurface: true }
  const agentIndex = STEPS.findIndex((step) => step.id === 'agent')
  expect(resolveStepIndex(0, simple, 'forward')).toBe(agentIndex)
  expect(resolveStepIndex(agentIndex - 1, simple, 'backward')).toBe(agentIndex)
  const visible = STEPS.map((_, index) => index).filter((i) => !isSkippedStepIndex(i, simple))
  expect(visible.map((index) => STEPS[index].id)).toEqual(['agent', 'theme', 'notifications'])
})
