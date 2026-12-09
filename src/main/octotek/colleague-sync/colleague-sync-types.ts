// Colleague sync's contract with this computer and what it reports to Settings.
import { createHash } from 'node:crypto'
import {
  canonicalColleagueSnapshot,
  type ColleagueSnapshot
} from '../../../shared/octotek/colleague-sync-snapshot'
import type { SettingsSyncAccount } from '../settings-sync/settings-sync-service'
import type { SettingsSyncFetch } from '../settings-sync/settings-sync-client'
import type { SyncPollOutcome } from '../settings-sync/sync-poll'

/** This computer's colleagues, as sync sees them. */
export type ColleagueHost = {
  /** False while bots are off or not loaded: an empty list then must not read as every colleague removed. */
  ready(): boolean
  /** Why it isn't ready, for the sync status. */
  notReadyReason?(): string
  /** Colleagues that may sync (set up, owned here). */
  list(): { botId: string; name: string }[]
  /** Null once it is gone; throws when it can't be synced, with a reason the status shows. */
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

/** What the last pass did, for the Settings sync section. */
export type ColleagueSyncStatus = {
  outcome: ColleagueSyncOutcome | null
  lastAttemptAt: number | null
  /** The last pass that reached the account and finished. */
  lastSyncedAt: number | null
  /** Colleagues linked with the account on this computer. */
  colleagues: number
  /** Colleagues that couldn't sync in the last pass, and why. */
  problems: { name: string; message: string }[]
  /** Set when colleagues can't sync here at all. */
  blocked?: string
}

export function colleagueSnapshotHash(snapshot: ColleagueSnapshot): string {
  return createHash('sha256').update(canonicalColleagueSnapshot(snapshot)).digest('hex')
}

/** Holds the last pass's status and tells Settings when it changes. */
export class ColleagueSyncStatusBoard {
  private status: ColleagueSyncStatus = {
    outcome: null,
    lastAttemptAt: null,
    lastSyncedAt: null,
    colleagues: 0,
    problems: []
  }
  private readonly listeners = new Set<(status: ColleagueSyncStatus) => void>()

  get(): ColleagueSyncStatus {
    return this.status
  }

  on(listener: (status: ColleagueSyncStatus) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  publish(
    outcome: ColleagueSyncOutcome,
    now: number,
    pass: Pick<ColleagueSyncStatus, 'colleagues' | 'problems' | 'blocked'>
  ): void {
    const reached = outcome === 'updated' || outcome === 'in-sync'
    this.status = {
      outcome,
      lastAttemptAt: now,
      lastSyncedAt: reached ? now : this.status.lastSyncedAt,
      colleagues: pass.colleagues,
      problems: pass.problems,
      ...(pass.blocked ? { blocked: pass.blocked } : {})
    }
    for (const listener of this.listeners) {
      listener(this.status)
    }
  }
}
