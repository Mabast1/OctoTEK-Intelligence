import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** What this computer remembers about syncing; kept apart from upstream's settings file. */
export type SettingsSyncState = {
  /** Per computer: a person can keep one machine's look to itself. */
  enabled: boolean
  /** The account the stamps and revision belong to. */
  userId?: string
  /** The account copy's revision this computer last saw. */
  revision: number
  /** When each synced key last changed, as this computer knows it (epoch ms). */
  stamps: Record<string, number>
}

export const SETTINGS_SYNC_STATE_FILE = 'octotek-settings-sync.json'

export function defaultSettingsSyncState(): SettingsSyncState {
  return { enabled: true, revision: 0, stamps: {} }
}

export function settingsSyncStatePath(userDataPath: string): string {
  return join(userDataPath, SETTINGS_SYNC_STATE_FILE)
}

export function readSettingsSyncState(path: string): SettingsSyncState {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as Partial<SettingsSyncState>
    const stamps: Record<string, number> = {}
    if (raw.stamps && typeof raw.stamps === 'object') {
      for (const [key, value] of Object.entries(raw.stamps)) {
        if (typeof value === 'number' && Number.isFinite(value)) {
          stamps[key] = value
        }
      }
    }
    return {
      enabled: raw.enabled !== false,
      ...(typeof raw.userId === 'string' ? { userId: raw.userId } : {}),
      revision:
        typeof raw.revision === 'number' && Number.isInteger(raw.revision) && raw.revision >= 0
          ? raw.revision
          : 0,
      stamps
    }
  } catch {
    return defaultSettingsSyncState()
  }
}

export function writeSettingsSyncState(path: string, state: SettingsSyncState): void {
  mkdirSync(dirname(path), { recursive: true })
  const temp = `${path}.tmp`
  writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 })
  renameSync(temp, path)
}
