import type { Translate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { readWorkModePolicy } from './use-work-mode-policy'

/**
 * What Simple mode calls a project and how it offers them. Every simple-mode project label
 * lives here, so the wording can change in one place.
 */
export function simpleModeProjectNouns(t: Translate) {
  return {
    plural: t('workMode.nouns.plural', 'Projects'),
    addTitle: t('workMode.nouns.addTitle', 'Add a project'),
    newItem: t('workMode.nouns.newItem', 'New project'),
    newItemDescription: t('workMode.nouns.newItemDescription', 'Start with a new, empty folder'),
    createTitle: t('workMode.nouns.createTitle', 'Create a new project'),
    createAction: t('workMode.nouns.createAction', 'Create project'),
    openFolder: t('workMode.nouns.openFolder', 'Open a folder'),
    openFolderDescription: t(
      'workMode.nouns.openFolderDescription',
      'Use a folder you already have: documents, drawings, spreadsheets'
    ),
    selectHint: t('workMode.nouns.selectHint', 'Pick a project from the sidebar to begin.'),
    previous: t('workMode.nouns.previous', 'Previous project'),
    next: t('workMode.nouns.next', 'Next project'),
    noProjects: t('workMode.nouns.noProjects', 'No projects yet'),
    browseFilesHint: t('workMode.nouns.browseFilesHint', 'Open a project to see its files'),
    emptyHint: t('workMode.nouns.emptyHint', 'Open a folder or start a new project to begin.'),
    modeSummary: t(
      'workMode.modes.simple.summary',
      'Chat, files and colleagues come first. Projects are plain folders, and git, branches and pull requests stay out of the way.'
    )
  }
}

export type SimpleModeProjectNouns = ReturnType<typeof simpleModeProjectNouns>

/** For empty states that cannot take a hook: the Simple mode wording, or null in Developer mode. */
export function simpleModeText(
  t: Translate,
  pick: (nouns: SimpleModeProjectNouns) => string
): string | null {
  return readWorkModePolicy(useAppStore.getState()).showGit ? null : pick(simpleModeProjectNouns(t))
}
