import { homedir } from 'node:os'
import type { GlobalSettings } from '../../shared/settings/global-settings-types'
import { UPSTREAM_HOME_FOLDER_NAME } from '../../shared/branding/product-brand'
import { normalizeRuntimePathForComparison } from '../../shared/file-access/cross-platform-path'
import { buildWorkspaceDirHistoryForUpdate } from '../persistence/applying-settings/terminal-settings-migrations'

/** Moves an untouched upstream default (~/orca/workspaces) to this build's default; the old root stays in history so existing workspaces keep showing. */
export function migrateUpstreamDefaultWorkspaceDir(
  settings: Partial<GlobalSettings>,
  defaults: GlobalSettings,
  homeDir: string = homedir()
): Partial<GlobalSettings> {
  const stored = settings.workspaceDir
  if (typeof stored !== 'string') {
    return settings
  }
  const separator = homeDir.includes('\\') ? '\\' : '/'
  const upstreamDefault = [
    homeDir.replace(/[\\/]+$/, ''),
    UPSTREAM_HOME_FOLDER_NAME,
    'workspaces'
  ].join(separator)
  const storedKey = normalizeRuntimePathForComparison(stored)
  if (
    storedKey !== normalizeRuntimePathForComparison(upstreamDefault) ||
    storedKey === normalizeRuntimePathForComparison(defaults.workspaceDir)
  ) {
    return settings
  }
  const history = buildWorkspaceDirHistoryForUpdate(
    { ...defaults, ...settings },
    { workspaceDir: defaults.workspaceDir }
  )
  return {
    ...settings,
    workspaceDir: defaults.workspaceDir,
    ...(history ? { workspaceDirHistory: history } : {})
  }
}
