import {
  OCTOTEK_SYNCED_SETTING_KEYS,
  type OctotekSyncedSettingKey
} from '../../../shared/octotek/settings-sync-keys'

/** The account's saved copy: values plus when each key last changed (epoch ms). */
export type SyncedSettingsDocument = {
  revision: number
  values: Record<string, unknown>
  updatedAt: Record<string, number>
}

export type SettingsMergeResult = {
  /** Remote values this computer should take on. */
  apply: Partial<Record<OctotekSyncedSettingKey, unknown>>
  /** The merged copy, which becomes both the account's copy and this computer's stamps. */
  merged: { values: Record<string, unknown>; updatedAt: Record<string, number> }
  /** Whether the account's copy is missing something this computer has newer. */
  needsUpload: boolean
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Newest change wins, key by key. A key this computer never changed counts as stamp 0, and a tie
 * goes to the account, so a fresh computer takes on the account's look instead of overwriting it.
 */
export function mergeSyncedSettings(
  local: Record<string, unknown>,
  localStamps: Record<string, number>,
  remote: SyncedSettingsDocument
): SettingsMergeResult {
  const apply: Partial<Record<OctotekSyncedSettingKey, unknown>> = {}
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
  return { apply, merged: { values, updatedAt }, needsUpload }
}
