import {
  isOctotekSyncedSettingKey,
  OCTOTEK_SYNCED_SETTING_KEYS
} from '../../../shared/octotek/settings-sync-keys'
import {
  mergeSyncedProjects,
  OCTOTEK_PROJECTS_SYNC_KEY,
  parseSyncedProjects
} from '../../../shared/octotek/project-sync'
import { sameJson } from '../../../shared/octotek/stable-json'

/** Keys in the account's copy: the allowlisted settings plus the projects list. */
export function isSyncedDocumentKey(key: string): boolean {
  return key === OCTOTEK_PROJECTS_SYNC_KEY || isOctotekSyncedSettingKey(key)
}

/** The account's saved copy: values plus when each key last changed (epoch ms). */
export type SyncedSettingsDocument = {
  revision: number
  values: Record<string, unknown>
  updatedAt: Record<string, number>
}

export type SettingsMergeResult = {
  /** Remote values this computer should take on. */
  apply: Record<string, unknown>
  /** The merged copy, which becomes both the account's copy and this computer's stamps. */
  merged: { values: Record<string, unknown>; updatedAt: Record<string, number> }
  /** Whether the account's copy is missing something this computer has newer. */
  needsUpload: boolean
}

// Key order never counts as a change: the account copy comes back from jsonb with keys reordered.
const same = sameJson

/**
 * Newest change wins, key by key. A key this computer never changed counts as stamp 0, and a tie
 * goes to the account, so a fresh computer takes on the account's look instead of overwriting it.
 */
export function mergeSyncedSettings(
  local: Record<string, unknown>,
  localStamps: Record<string, number>,
  remote: SyncedSettingsDocument
): SettingsMergeResult {
  const apply: Record<string, unknown> = {}
  const values: Record<string, unknown> = {}
  const updatedAt: Record<string, number> = {}
  let needsUpload = false
  for (const key of OCTOTEK_SYNCED_SETTING_KEYS) {
    const localValue = local[key]
    const localStamp = localStamps[key] ?? 0
    const remoteHas = Object.hasOwn(remote.values, key)
    const remoteStamp = remote.updatedAt[key] ?? 0
    if (remoteHas && (localValue === undefined || remoteStamp >= localStamp)) {
      values[key] = remote.values[key]
      updatedAt[key] = remoteStamp
      if (!same(localValue, remote.values[key])) {
        apply[key] = remote.values[key]
      }
      continue
    }
    if (localValue === undefined) {
      continue
    }
    values[key] = localValue
    updatedAt[key] = localStamp
    if (!remoteHas || !same(localValue, remote.values[key]) || remoteStamp !== localStamp) {
      needsUpload = true
    }
  }
  // Projects merge entry by entry, so two computers adding different ones keep both.
  if (
    local[OCTOTEK_PROJECTS_SYNC_KEY] !== undefined ||
    Object.hasOwn(remote.values, OCTOTEK_PROJECTS_SYNC_KEY)
  ) {
    const mine = parseSyncedProjects(local[OCTOTEK_PROJECTS_SYNC_KEY])
    const theirs = parseSyncedProjects(remote.values[OCTOTEK_PROJECTS_SYNC_KEY])
    const projects = mergeSyncedProjects(mine, theirs)
    values[OCTOTEK_PROJECTS_SYNC_KEY] = projects
    updatedAt[OCTOTEK_PROJECTS_SYNC_KEY] = Math.max(
      localStamps[OCTOTEK_PROJECTS_SYNC_KEY] ?? 0,
      remote.updatedAt[OCTOTEK_PROJECTS_SYNC_KEY] ?? 0
    )
    if (!same(projects, mine)) {
      apply[OCTOTEK_PROJECTS_SYNC_KEY] = projects
    }
    if (!same(projects, theirs) || !Object.hasOwn(remote.values, OCTOTEK_PROJECTS_SYNC_KEY)) {
      needsUpload = true
    }
  }
  return { apply, merged: { values, updatedAt }, needsUpload }
}
