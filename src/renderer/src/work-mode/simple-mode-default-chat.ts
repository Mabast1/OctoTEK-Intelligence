import type { AppState } from '@/store/types'
import type { AgentLaunchPreferences } from '@/runtime/agent-launch-settings/host-agent-launch-preferences-resource'
import { normalizeDisabledTuiAgents } from '../../../shared/agent-launch/catalog/tui-agent-selection'
import type { TuiAgent } from '../../../shared/agent-launch/catalog/tui-agent'
import { readWorkModePolicy } from './use-work-mode-policy'

// The built-in chats, in the order Simple mode reaches for them. Both offer sign-in and setup in the chat itself.
const SIMPLE_MODE_CHAT_AGENTS: readonly TuiAgent[] = ['claude', 'codex']

/**
 * Simple mode never seeds a shell in an empty project: with no usable saved default agent (Auto,
 * Blank Terminal or a turned-off agent), it uses the first built-in chat that is not turned off. Developer mode keeps
 * the saved preference exactly.
 */
export function workModeChatPreferences(
  state: Pick<AppState, 'settings'>,
  preferences: AgentLaunchPreferences
): { preferences: AgentLaunchPreferences; forceChat: boolean } {
  if (readWorkModePolicy(state).mode !== 'simple') {
    return { preferences, forceChat: false }
  }
  const chosen = preferences.defaultTuiAgent
  const disabled = new Set(normalizeDisabledTuiAgents(preferences.disabledTuiAgents))
  if (chosen && chosen !== 'blank' && !disabled.has(chosen)) {
    return { preferences, forceChat: true }
  }
  const fallback = SIMPLE_MODE_CHAT_AGENTS.find((agent) => !disabled.has(agent))
  return {
    preferences: fallback ? { ...preferences, defaultTuiAgent: fallback } : preferences,
    forceChat: true
  }
}
