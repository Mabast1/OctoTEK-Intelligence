import { createHash, randomUUID } from 'node:crypto'
import {
  canonicalColleagueSnapshot,
  parseColleagueSnapshot,
  type ColleagueSnapshot
} from '../../../shared/octotek/colleague-sync-snapshot'
import type { SettingsSyncAccount } from '../settings-sync/settings-sync-service'
import type { SettingsSyncFetch } from '../settings-sync/settings-sync-client'
import { SyncPoll, type SyncPollOutcome } from '../settings-sync/sync-poll'
import {
  getRemoteColleague,
  listRemoteColleagues,
  uploadRemoteColleague,
  type RemoteColleagueRecord
} from './colleague-sync-client'
import { planColleagueSync, type LocalColleague } from './colleague-sync-plan'
import {
  readColleagueSyncState,
  writeColleagueSyncState,
  type ColleagueSyncState
} from './colleague-sync-state'

/** This computer's colleagues, as sync sees them. */
export type ColleagueHost = {
  /** False while bots are off or not loaded: an empty list then must not read as every colleague removed. */
  ready(): boolean
  /** Colleagues that may sync (set up, owned here). */
  list(): { botId: string; name: string }[]
  read(botId: string): Promise<ColleagueSnapshot | null>
  /** Makes a colleague from a snapshot; resolves its bot id. */
  create(snapshot: ColleagueSnapshot): Promise<string>
  apply(botId: string, snapshot: ColleagueSnapshot): Promise<void>
  remove(botId: string): Promise<void>
}

export type ColleagueSyncDeps = {
  statePath: string
  fetch: SettingsSyncFetch
  host: ColleagueHost
  /** Shares the settings sync switch, so one choice covers both. */
  isEnabled(): boolean | Promise<boolean>
  getAccount(): Promise<SettingsSyncAccount | null>
  now?: () => number
  log?: (message: string, error?: unknown) => void
}

export type ColleagueSyncOutcome = SyncPollOutcome

const POLL_BASE_MS = 5 * 60_000
const POLL_MAX_MS = 60 * 60_000

export function colleagueSnapshotHash(snapshot: ColleagueSnapshot): string {
  return createHash('sha256').update(canonicalColleagueSnapshot(snapshot)).digest('hex')
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export class OctotekColleagueSync {
  private state: ColleagueSyncState
  private running: Promise<ColleagueSyncOutcome> | null = null
  private rerun = false
  private readonly now: () => number
  private readonly loaded: Promise<void>
  private saving: Promise<void>
  // SOUL.md and skill edits don't announce themselves, so a backing-off check catches those.
  private readonly poll = new SyncPoll(() => this.sync(), POLL_BASE_MS, POLL_MAX_MS)

  constructor(private readonly deps: ColleagueSyncDeps) {
    this.state = { links: [] }
    this.now = deps.now ?? Date.now
    this.loaded = readColleagueSyncState(deps.statePath).then((stored) => {
      this.state = stored
    })
    this.saving = this.loaded
  }

  stop(): void {
    this.poll.cancel()
  }

  /** Overlapping calls coalesce into one rerun. */
  sync(): Promise<ColleagueSyncOutcome> {
    if (this.running) {
      this.rerun = true
      return this.running
    }
    this.running = (async () => {
      let outcome: ColleagueSyncOutcome
      do {
        this.rerun = false
        outcome = await this.syncOnce()
      } while (this.rerun)
      this.poll.settle(outcome)
      return outcome
    })().finally(() => {
      this.running = null
    })
    return this.running
  }

  private async syncOnce(): Promise<ColleagueSyncOutcome> {
    await this.loaded
    if (!(await this.deps.isEnabled()) || !this.deps.host.ready()) {
      return 'disabled'
    }
    let account: SettingsSyncAccount | null
    try {
      account = await this.deps.getAccount()
    } catch (error) {
      this.deps.log?.('could not read the signed-in account', error)
      return 'failed'
    }
    if (!account) {
      return 'signed-out'
    }
    if (this.state.userId !== account.userId) {
      // Another account: its colleagues are matched afresh, by name.
      this.state = { userId: account.userId, links: [] }
      await this.save()
    }
    const signedIn = account
    try {
      const result = await signedIn.withAccessToken((token) => this.exchange(signedIn, token))
      return result ? result.value : 'reconnect-required'
    } catch (error) {
      this.deps.log?.('colleague sync failed', error)
      return 'failed'
    }
  }

  private async readLocal(): Promise<{
    entries: LocalColleague[]
    snapshots: Map<string, ColleagueSnapshot>
  }> {
    const entries: LocalColleague[] = []
    const snapshots = new Map<string, ColleagueSnapshot>()
    for (const { botId, name } of this.deps.host.list()) {
      const snapshot = await this.deps.host.read(botId)
      if (snapshot) {
        snapshots.set(botId, snapshot)
        entries.push({ botId, name, hash: colleagueSnapshotHash(snapshot) })
      }
    }
    return { entries, snapshots }
  }

  private async exchange(
    account: SettingsSyncAccount,
    token: string
  ): Promise<ColleagueSyncOutcome> {
    const remote = await listRemoteColleagues(this.deps.fetch, account.endpoint, token)
    if (!remote) {
      return 'disabled'
    }
    const remoteById = new Map(remote.map((entry) => [entry.syncId, entry]))
    const local = await this.readLocal()
    const localById = new Map(local.entries.map((entry) => [entry.botId, entry]))
    const actions = planColleagueSync(local.entries, remote, this.state.links)
    const links = new Map(this.state.links.map((link) => [link.syncId, link]))
    const adopted = new Set<string>()
    let changed = false

    const fetchRecord = (syncId: string) =>
      getRemoteColleague(this.deps.fetch, account.endpoint, token, syncId)
    const linkTo = async (botId: string, syncId: string, updatedAt: number) => {
      const snapshot = await this.deps.host.read(botId)
      links.set(syncId, {
        botId,
        syncId,
        updatedAt,
        hash: snapshot ? colleagueSnapshotHash(snapshot) : ''
      })
    }
    const takeOn = async (record: RemoteColleagueRecord, botId: string | null) => {
      if (record.deleted) {
        if (botId) {
          await this.deps.host.remove(botId)
        }
        links.delete(record.syncId)
        changed = true
        return
      }
      const snapshot = parseColleagueSnapshot(record.data)
      if (!snapshot) {
        // A newer OctoTEK's colleague, or a damaged one: leave it for a later version.
        this.deps.log?.(`skipped colleague ${record.syncId}: unreadable snapshot`)
        return
      }
      const target = botId ?? (await this.deps.host.create(snapshot))
      if (botId) {
        await this.deps.host.apply(botId, snapshot)
      }
      // The hash is of what landed here, so a re-encoded picture doesn't send it straight back.
      await linkTo(target, record.syncId, record.updatedAt)
      changed = true
    }
    const upload = async (botId: string, syncId: string, deleted: boolean) => {
      const snapshot = deleted ? null : local.snapshots.get(botId)
      if (!deleted && !snapshot) {
        return
      }
      const updatedAt = Math.max(this.now(), (remoteById.get(syncId)?.updatedAt ?? 0) + 1)
      const hash = snapshot ? colleagueSnapshotHash(snapshot) : ''
      const result = await uploadRemoteColleague(this.deps.fetch, account.endpoint, token, {
        syncId,
        updatedAt,
        deleted,
        hash,
        data: snapshot ? { ...snapshot } : null
      })
      if (result.status === 'stale') {
        await takeOn(result.current, deleted ? null : botId)
        return
      }
      if (deleted) {
        links.delete(syncId)
      } else {
        links.set(syncId, { botId, syncId, hash, updatedAt: result.colleague.updatedAt })
      }
      changed = true
    }

    for (const action of actions) {
      try {
        switch (action.kind) {
          case 'relink':
            links.set(action.syncId, {
              botId: action.botId,
              syncId: action.syncId,
              hash: localById.get(action.botId)?.hash ?? '',
              updatedAt: action.updatedAt
            })
            break
          case 'forget':
            links.delete(action.syncId)
            break
          case 'upload':
            await upload(action.botId, action.syncId, false)
            break
          case 'upload-delete':
            await upload(action.botId, action.syncId, true)
            break
          case 'apply':
          case 'delete-local': {
            const record = await fetchRecord(action.syncId)
            if (record) {
              await takeOn(record, action.botId)
            }
            break
          }
          case 'create': {
            const record = await fetchRecord(action.syncId)
            if (!record || record.deleted) {
              break
            }
            const snapshot = parseColleagueSnapshot(record.data)
            // First sync on this computer: a same-named colleague that isn't linked yet is this one.
            const twin = snapshot
              ? local.entries.find(
                  (entry) =>
                    !adopted.has(entry.botId) &&
                    ![...links.values()].some((link) => link.botId === entry.botId) &&
                    sameName(entry.name, snapshot.name)
                )
              : undefined
            if (twin) {
              adopted.add(twin.botId)
            }
            await takeOn(record, twin?.botId ?? null)
            break
          }
          case 'publish':
            if (!adopted.has(action.botId)) {
              await upload(action.botId, randomUUID(), false)
            }
            break
        }
      } catch (error) {
        // One colleague failing never holds up the rest; it is retried on the next pass.
        this.deps.log?.(`colleague ${action.kind} failed`, error)
      }
    }

    this.state = { ...this.state, links: [...links.values()] }
    await this.save()
    return changed ? 'updated' : 'in-sync'
  }

  /** Writes in order, after the saved state is read, so an older write never lands last. */
  private save(): Promise<void> {
    const snapshot = this.state
    this.saving = this.saving
      .then(() => writeColleagueSyncState(this.deps.statePath, snapshot))
      .catch((error: unknown) => this.deps.log?.('could not save colleague sync state', error))
    return this.saving
  }
}
