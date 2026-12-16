import type { Translate } from '@/i18n/use-translate'
import type { AddProjectMenuAction } from '@/components/sidebar/project-admission/dialog/add-repo-dialog-types'
import type { WorkModePolicy } from '../../../shared/work-mode/work-mode-policy'
import { simpleModeProjectNouns } from './work-mode-nouns'

type MenuItem = { action: AddProjectMenuAction; label: (t: Translate) => string }

/** Simple mode drops "Clone from URL" and speaks in folders and projects instead of repos. */
export function addProjectMenuItemsForWorkMode<T extends MenuItem>(
  items: readonly T[],
  policy: WorkModePolicy
): readonly T[] {
  if (policy.offerClone) {
    return items
  }
  return items
    .filter((item) => item.action !== 'clone')
    .map((item) => {
      if (item.action === 'browse') {
        return { ...item, label: (t: Translate) => `${simpleModeProjectNouns(t).openFolder}…` }
      }
      if (item.action === 'create') {
        return { ...item, label: (t: Translate) => `${simpleModeProjectNouns(t).newItem}…` }
      }
      return item
    })
}
