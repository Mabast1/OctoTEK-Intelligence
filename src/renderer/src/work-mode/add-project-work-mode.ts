import { Folder, FolderOpen, GitBranch, type LucideIcon } from 'lucide-react'
import type { Translate } from '@/i18n/use-translate'
import { simpleModeProjectNouns } from './work-mode-nouns'
import type { WorkModePolicy } from '../../../shared/work-mode/work-mode-policy'
import type { AddRepoLocalStartAction } from '@/components/sidebar/project-admission/dialog/add-repo-local-start-actions'
import type { GitAvailability } from '@/components/sidebar/project-admission/create/create-project-defaults'

type StartActions = {
  primaryAction: AddRepoLocalStartAction
  secondaryActions: AddRepoLocalStartAction[]
}

/** Simple mode leads Add project with folders and drops cloning. */
export function applyWorkModeToAddProjectActions(
  actions: StartActions,
  policy: WorkModePolicy,
  t: Translate
): StartActions {
  if (policy.offerClone) {
    return actions
  }
  const nouns = simpleModeProjectNouns(t)
  return {
    primaryAction: {
      ...actions.primaryAction,
      icon: FolderOpen,
      title: nouns.openFolder,
      description: nouns.openFolderDescription
    },
    secondaryActions: actions.secondaryActions
      .filter((action) => action.kind !== 'clone')
      .map((action) =>
        action.kind === 'create'
          ? {
              ...action,
              icon: Folder,
              title: nouns.newItem,
              description: nouns.newItemDescription
            }
          : action
      )
  }
}

/** What "Create project" makes in this mode. Folders need no Git on the computer. */
export function createProjectKindPresentation(
  policy: WorkModePolicy,
  gitAvailability: GitAvailability,
  t: Translate
): {
  kindLabel: string
  title: string
  createAction: string
  icon: LucideIcon
  gitAvailability: GitAvailability
} {
  if (policy.createProjectsAsFolders) {
    return {
      kindLabel: t('workMode.addProject.folderKind', 'Folder'),
      title: simpleModeProjectNouns(t).createTitle,
      createAction: simpleModeProjectNouns(t).createAction,
      icon: Folder,
      gitAvailability: 'available'
    }
  }
  return {
    kindLabel: t('auto.components.sidebar.AddRepoCreateStep.11fd2a7db8', 'Git repository'),
    title: t('auto.components.sidebar.AddRepoCreateStep.c7b9f94456', 'Create a new project'),
    createAction: t('auto.components.sidebar.AddRepoCreateStep.45b7c26034', 'Create project'),
    icon: GitBranch,
    gitAvailability
  }
}
