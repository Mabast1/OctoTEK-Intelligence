import { describe, expect, it } from 'vitest'
import { getDefaultSettings } from '../../shared/orca-profiles/constants'
import { migrateUpstreamDefaultWorkspaceDir } from './upstream-workspace-dir-migration'

const home = '/Users/me'
const defaults = { ...getDefaultSettings(home), workspaceDir: '/Users/me/OctoTEK/workspaces' }

describe('migrateUpstreamDefaultWorkspaceDir', () => {
  it('moves the untouched upstream default and keeps its root for existing workspaces', () => {
    const migrated = migrateUpstreamDefaultWorkspaceDir(
      { workspaceDir: '/Users/me/orca/workspaces', nestWorkspaces: true },
      defaults,
      home
    )
    expect(migrated.workspaceDir).toBe('/Users/me/OctoTEK/workspaces')
    expect(migrated.workspaceDirHistory).toEqual([
      { path: '/Users/me/orca/workspaces', nestWorkspaces: true }
    ])
  })

  it('leaves a folder the user picked alone', () => {
    const settings = { workspaceDir: '/Users/me/code/worktrees' }
    expect(migrateUpstreamDefaultWorkspaceDir(settings, defaults, home)).toBe(settings)
  })
})
