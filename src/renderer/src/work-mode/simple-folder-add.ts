import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { confirmNonGitFolderAdd } from '@/components/sidebar/project-admission/dialog/non-git-folder-confirmation'
import { allocateEntryRequestId } from '@/components/sidebar/project-admission/menu/launch-add-project-menu-action'
import type { Repo } from '../../../shared/repository/repo-types'
import { readWorkModePolicy } from './use-work-mode-policy'

/** Simple mode opens a non-git folder straight away; developer mode asks "Open as Folder?" first. */
export function addNonGitFolderForWorkMode(
  openModal: AppState['openModal'],
  path: string,
  runtimeEnvironmentId: string | null | undefined
): Promise<Repo | null> {
  const state = useAppStore.getState()
  if (!readWorkModePolicy(state).createProjectsAsFolders) {
    return confirmNonGitFolderAdd(openModal, path)
  }
  return state.addNonGitFolder(path, { runtimeEnvironmentId: runtimeEnvironmentId ?? null })
}

/** Opens Add project straight on "Create a new project", so a new empty folder is one click away. */
export function openNewSimpleProject(): void {
  useAppStore.getState().openModal('add-repo', {
    entryRequest: { id: allocateEntryRequestId(), kind: 'create', hostId: null }
  })
}
