import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { getWorkModePolicy, type WorkModePolicy } from '../../../shared/work-mode/work-mode-policy'
import type { WorkMode } from '../../../shared/work-mode/work-mode-types'

function selectWorkMode(state: AppState): WorkMode | undefined {
  return state.settings?.workMode
}

/** Reads only the mode so unrelated settings writes don't re-render callers. */
export function useWorkModePolicy(): WorkModePolicy {
  const workMode = useAppStore(selectWorkMode)
  return getWorkModePolicy({ workMode })
}

/** For non-React code paths (store actions, dialogs opened from handlers). */
export function readWorkModePolicy(state: Pick<AppState, 'settings'>): WorkModePolicy {
  return getWorkModePolicy(state.settings)
}

// Folder pages' attached worktrees and their pull request checks are git views too.
const FOLDER_GIT_ITEM_IDS = new Set(['workspaces', 'pr-checks'])

/** Drops source control, checks and worktree tabs when the work mode hides git. */
export function withoutGitItemsUnless<T extends { id: string; gitOnly?: boolean }>(
  showGit: boolean,
  items: T[]
): T[] {
  return showGit
    ? items
    : items.filter((item) => !item.gitOnly && !FOLDER_GIT_ITEM_IDS.has(item.id))
}
