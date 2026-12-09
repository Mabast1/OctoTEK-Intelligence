import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { ColleagueLink } from './colleague-sync-plan'

/** What this computer last agreed with the account about each colleague. */
export type ColleagueSyncState = {
  /** The account the links belong to. */
  userId?: string
  links: ColleagueLink[]
}

export const COLLEAGUE_SYNC_STATE_FILE = 'octotek-colleague-sync.json'

export function colleagueSyncStatePath(userDataPath: string): string {
  return join(userDataPath, COLLEAGUE_SYNC_STATE_FILE)
}

function readLink(value: unknown): ColleagueLink | null {
  const link = (value ?? {}) as Record<string, unknown>
  return typeof link.botId === 'string' &&
    typeof link.syncId === 'string' &&
    typeof link.hash === 'string' &&
    typeof link.updatedAt === 'number' &&
    Number.isFinite(link.updatedAt)
    ? { botId: link.botId, syncId: link.syncId, hash: link.hash, updatedAt: link.updatedAt }
    : null
}

export function readColleagueSyncState(path: string): ColleagueSyncState {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
    const links = (Array.isArray(raw.links) ? raw.links : []).flatMap((entry) => {
      const link = readLink(entry)
      return link ? [link] : []
    })
    return { ...(typeof raw.userId === 'string' ? { userId: raw.userId } : {}), links }
  } catch {
    return { links: [] }
  }
}

export function writeColleagueSyncState(path: string, state: ColleagueSyncState): void {
  mkdirSync(dirname(path), { recursive: true })
  const temp = `${path}.tmp`
  writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 })
  renameSync(temp, path)
}
