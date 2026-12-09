import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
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
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const link: Record<string, unknown> = { ...value }
  return typeof link.botId === 'string' &&
    typeof link.syncId === 'string' &&
    typeof link.hash === 'string' &&
    typeof link.updatedAt === 'number' &&
    Number.isFinite(link.updatedAt)
    ? { botId: link.botId, syncId: link.syncId, hash: link.hash, updatedAt: link.updatedAt }
    : null
}

export async function readColleagueSyncState(path: string): Promise<ColleagueSyncState> {
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
    const raw: Record<string, unknown> =
      typeof parsed === 'object' && parsed !== null ? { ...parsed } : {}
    const links = (Array.isArray(raw.links) ? raw.links : []).flatMap((entry) => {
      const link = readLink(entry)
      return link ? [link] : []
    })
    return { ...(typeof raw.userId === 'string' ? { userId: raw.userId } : {}), links }
  } catch {
    return { links: [] }
  }
}

export async function writeColleagueSyncState(
  path: string,
  state: ColleagueSyncState
): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.tmp`
  await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 })
  await rename(temp, path)
}
