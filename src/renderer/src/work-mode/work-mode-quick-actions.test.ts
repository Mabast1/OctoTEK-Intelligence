import { describe, expect, it } from 'vitest'
import { withoutGitQuickActionsUnless } from './work-mode-quick-actions'

const actions = [
  { id: 'open-pull-request' },
  { id: 'git-graph' },
  { id: 'new-terminal-tab' },
  { id: 'create-workspace' },
  { id: 'delete-workspace' },
  { id: 'new-markdown-file' }
]

describe('withoutGitQuickActionsUnless', () => {
  it('keeps every action when git is shown', () => {
    expect(withoutGitQuickActionsUnless(true, actions)).toEqual(actions)
  })

  it('drops pull request, graph and worktree actions when git is hidden', () => {
    expect(withoutGitQuickActionsUnless(false, actions).map((a) => a.id)).toEqual([
      'new-terminal-tab',
      'new-markdown-file'
    ])
  })
})
