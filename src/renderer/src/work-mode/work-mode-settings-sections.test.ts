import { describe, expect, it } from 'vitest'
import { withoutGitSettingsSectionsUnless } from './work-mode-settings-sections'

const sections = [{ id: 'general' }, { id: 'workspace-cleanup' }, { id: 'git' }, { id: 'chat' }]

describe('withoutGitSettingsSectionsUnless', () => {
  it('keeps every pane in Developer mode', () => {
    expect(withoutGitSettingsSectionsUnless(true, sections)).toEqual(sections)
  })

  it('hides the git and worktree cleanup panes in Simple mode', () => {
    expect(withoutGitSettingsSectionsUnless(false, sections).map((s) => s.id)).toEqual([
      'general',
      'chat'
    ])
  })
})
