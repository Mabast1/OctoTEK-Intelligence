import type { WorkMode, WorkModeSettings } from './work-mode-types'
import { readWorkRole } from './work-roles'
import type { AgentDefaultSurface } from '../native-chat/settings/native-chat-appearance-settings'

/** What the app shows in a work mode. Every simple-mode check in the UI reads this. */
export type WorkModePolicy = {
  mode: WorkMode
  /** Branches, worktrees, pull requests, checks and source control. */
  showGit: boolean
  /** The Tasks view, which lists GitHub, GitLab, Linear and Jira work items. */
  showTaskBoard: boolean
  /** The welcome flow's "Chat or Terminal?" page; simple mode always uses chat. */
  askAgentSurface: boolean
  /** GitHub CLI and Windows Terminal setup pages in the welcome flow. */
  showDeveloperSetupSteps: boolean
  /** New projects are plain folders, never initialized as git repos. */
  createProjectsAsFolders: boolean
  /** Clone from URL in Add project. */
  offerClone: boolean
}

export function readWorkMode(settings: WorkModeSettings | null | undefined): WorkMode {
  const stored = settings?.workMode
  if (stored === 'simple' || stored === 'developer') {
    return stored
  }
  // Untrusted or older values fall back to the full app.
  return 'developer'
}

function buildPolicy(mode: WorkMode): WorkModePolicy {
  const developer = mode === 'developer'
  return {
    mode,
    showGit: developer,
    showTaskBoard: developer,
    askAgentSurface: developer,
    showDeveloperSetupSteps: developer,
    createProjectsAsFolders: !developer,
    offerClone: developer
  }
}

// One object per mode keeps the policy referentially stable for hook dependencies.
const POLICIES: Record<WorkMode, WorkModePolicy> = {
  simple: buildPolicy('simple'),
  developer: buildPolicy('developer')
}

export function getWorkModePolicy(settings: WorkModeSettings | null | undefined): WorkModePolicy {
  return POLICIES[readWorkMode(settings)]
}

/** Settings written when someone picks a role: the role and the mode it implies. */
export function workRoleSelectionUpdate(roleId: string): Required<WorkModeSettings> | null {
  const role = readWorkRole(roleId)
  return role ? { workRole: role.id, workMode: role.defaultMode } : null
}

/** Settings for entering a mode. Simple mode leads with chat, so new projects open a chat, not a shell. */
export function workModeEntryUpdate(
  workMode: WorkMode
): Pick<WorkModeSettings, 'workMode'> & { agentDefaultSurface?: AgentDefaultSurface } {
  return workMode === 'simple' ? { workMode, agentDefaultSurface: 'chat' } : { workMode }
}
