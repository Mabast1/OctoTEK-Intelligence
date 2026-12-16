import type { WorktreeCardProperty } from '../../../shared/ui-chrome/ui-chrome-types'

// Branch, CI, pull request and linked task details are git and tracker chrome.
const GIT_CARD_PROPERTIES = new Set<WorktreeCardProperty>([
  'ci',
  'branch',
  'pr',
  'issue',
  'linear-issue',
  'jira-issue'
])

export function withoutGitCardPropertiesUnless(
  showGit: boolean,
  properties: WorktreeCardProperty[]
): WorktreeCardProperty[] {
  return showGit ? properties : properties.filter((property) => !GIT_CARD_PROPERTIES.has(property))
}
