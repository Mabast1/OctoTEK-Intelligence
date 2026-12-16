// Palette quick actions that only make sense with git: pull requests, the
// commit graph and worktree create/delete. Simple mode hides them.
const GIT_QUICK_ACTION_IDS = new Set([
  'open-pull-request',
  'git-graph',
  'create-workspace',
  'delete-workspace'
])

export function withoutGitQuickActionsUnless<T extends { id: string }>(
  showGit: boolean,
  actions: T[]
): T[] {
  return showGit ? actions : actions.filter((action) => !GIT_QUICK_ACTION_IDS.has(action.id))
}
