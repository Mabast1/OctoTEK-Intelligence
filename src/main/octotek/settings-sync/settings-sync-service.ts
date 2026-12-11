import {
  downloadSyncedSettings,
  uploadSyncedSettings,
  type SettingsSyncFetch
} from './settings-sync-client'
import {
  isSyncedDocumentKey,
  mergeSyncedSettings,
  type SyncedSettingsDocument
} from './settings-sync-merge'
import { SyncBudget, SyncPoll, type SyncPollOutcome } from './sync-poll'
import {
  defaultSettingsSyncState,
  readSettingsSyncState,
  writeSettingsSyncState,
  type SettingsSyncState
} from './settings-sync-state'
import { stableJson } from '../../../shared/octotek/stable-json'

/** The signed-in OctoTEK account, or null when signed out or sign-in is not OctoTEK's. */
export type SettingsSyncAccount = {
  userId: string
  endpoint: string
  /** Runs with a fresh access token; resolves null when the person must sign in again. */
  withAccessToken<T>(operation: (accessToken: string) => Promise<T>): Promise<{ value: T } | null>
}

export type SettingsSyncDeps = {
  statePath: string
  fetch: SettingsSyncFetch
  getSettings(): Record<string, unknown>
  applySettings(updates: Record<string, unknown>): Promise<void>
  onSettingsChanged(listener: (updates: Record<string, unknown>) => void): () => void
  getAccount(): Promise<SettingsSyncAccount | null>
  now?: () => number
  log?: (message: string, error?: unknown) => void
}

export type SettingsSyncOutcome = SyncPollOutcome

export type SettingsSyncStatus = {
  outcome: SettingsSyncOutcome | null
  lastAttemptAt: number | null
  lastSyncedAt: number | null
}

const UPLOAD_DELAY_MS = 2_000
const POLL_BASE_MS = 5 * 60_000
const POLL_MAX_MS = 60 * 60_000
const MAX_CONFLICT_RETRIES = 3
/** Passes one sync() may chain for edits made while it ran; more wait for the next check. */
const MAX_PASSES_PER_SYNC = 3

export class OctotekSettingsSync {
  private state: SettingsSyncState
  private applying = false
  private running: Promise<SettingsSyncOutcome> | null = null
  private rerun = false
  private uploadTimer: ReturnType<typeof setTimeout> | null = null
  private readonly poll = new SyncPoll(() => this.sync(), POLL_BASE_MS, POLL_MAX_MS)
  private status: SettingsSyncStatus = { outcome: null, lastAttemptAt: null, lastSyncedAt: null }
  private readonly statusListeners = new Set<(status: SettingsSyncStatus) => void>()
  private unsubscribe: (() => void) | null = null
  private readonly now: () => number
  private enabledSetBeforeLoad = false
  private readonly budget: SyncBudget
  private readonly loaded: Promise<void>
  private saving: Promise<void>

  constructor(private readonly deps: SettingsSyncDeps) {
    this.state = defaultSettingsSyncState()
    this.now = deps.now ?? Date.now
    this.budget = new SyncBudget(this.now)
    this.loaded = readSettingsSyncState(deps.statePath).then((stored) => {
      // Changes made before the file was read keep their newer stamps.
      const stamps = { ...stored.stamps }
      for (const [key, stamp] of Object.entries(this.state.stamps)) {
        stamps[key] = Math.max(stamp, stamps[key] ?? 0)
      }
      this.state = {
        ...stored,
        stamps,
        enabled: this.enabledSetBeforeLoad ? this.state.enabled : stored.enabled
      }
    })
    this.saving = this.loaded
  }

  start(): void {
    if (this.unsubscribe) {
      return
    }
    this.unsubscribe = this.deps.onSettingsChanged((updates) => this.localChanged(updates))
    void this.sync()
  }

  stop(): void {
    this.unsubscribe?.()
    this.unsubscribe = null
    this.poll.cancel()
    if (this.uploadTimer) {
      clearTimeout(this.uploadTimer)
    }
    this.uploadTimer = null
  }

  getStatus(): SettingsSyncStatus {
    return this.status
  }

  onStatus(listener: (status: SettingsSyncStatus) => void): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }

  /** Resolves once this computer's saved sync state is read. */
  whenLoaded(): Promise<void> {
    return this.loaded
  }

  isEnabled(): boolean {
    return this.state.enabled
  }

  /** The account this computer last synced with. */
  accountUserId(): string | undefined {
    return this.state.userId
  }

  setEnabled(enabled: boolean): void {
    this.enabledSetBeforeLoad = true
    this.state = { ...this.state, enabled }
    void this.save()
    if (enabled) {
      void this.sync()
    }
  }

  /** Syncs now: after sign-in, app focus or a toggle. Overlapping calls coalesce into one rerun. */
  sync(): Promise<SettingsSyncOutcome> {
    if (this.running) {
      this.rerun = true
      return this.running
    }
    this.running = (async () => {
      let outcome: SettingsSyncOutcome
      let passes = 0
      do {
        this.rerun = false
        outcome = await this.syncOnce()
        passes += 1
      } while (this.rerun && passes < MAX_PASSES_PER_SYNC)
      if (this.rerun) {
        // Still changing after several passes: pick it up shortly instead of looping here.
        this.rerun = false
        this.scheduleUpload()
      }
      this.poll.settle(outcome)
      const now = this.now()
      const reached = outcome === 'updated' || outcome === 'in-sync'
      this.status = {
        outcome,
        lastAttemptAt: now,
        lastSyncedAt: reached ? now : this.status.lastSyncedAt
      }
      for (const listener of this.statusListeners) {
        listener(this.status)
      }
      return outcome
    })().finally(() => {
      this.running = null
    })
    return this.running
  }

  private localChanged(updates: Record<string, unknown>): void {
    if (this.applying) {
      return
    }
    // Startup and side-effect writes often put back the value the account already has.
    const synced = this.state.synced ?? {}
    const keys = Object.keys(updates).filter(
      (key) => isSyncedDocumentKey(key) && !matchesSynced(synced[key], updates[key])
    )
    if (keys.length === 0) {
      return
    }
    const stamp = this.now()
    const stamps = { ...this.state.stamps }
    for (const key of keys) {
      stamps[key] = stamp
    }
    this.state = { ...this.state, stamps }
    void this.save()
    if (!this.state.enabled) {
      return
    }
    this.scheduleUpload()
  }

  private scheduleUpload(): void {
    if (this.uploadTimer) {
      clearTimeout(this.uploadTimer)
    }
    this.uploadTimer = setTimeout(() => {
      this.uploadTimer = null
      void this.sync()
    }, UPLOAD_DELAY_MS)
    this.uploadTimer.unref?.()
  }

  private async syncOnce(): Promise<SettingsSyncOutcome> {
    await this.loaded
    if (!this.state.enabled) {
      await this.saving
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
    if (!this.budget.take()) {
      // Something keeps asking to sync; the next check comes after the poll delay.
      this.deps.log?.('settings sync paused: too many syncs in the last few minutes')
      return 'waiting'
    }
    if (this.state.userId !== account.userId) {
      // A new account on this computer: its saved copy wins over what was here.
      this.state = {
        enabled: this.state.enabled,
        userId: account.userId,
        revision: 0,
        stamps: {},
        synced: {}
      }
      await this.save()
    }
    const signedIn = account
    try {
      const result = await signedIn.withAccessToken((token) => this.exchange(signedIn, token))
      return result ? result.value : 'reconnect-required'
    } catch (error) {
      this.deps.log?.('settings sync failed', error)
      return 'failed'
    }
  }

  private async exchange(
    account: SettingsSyncAccount,
    token: string
  ): Promise<SettingsSyncOutcome> {
    let remote: SyncedSettingsDocument = await downloadSyncedSettings(
      this.deps.fetch,
      account.endpoint,
      token
    )
    let changedHere = false
    for (let attempt = 0; attempt < MAX_CONFLICT_RETRIES; attempt += 1) {
      const stampsAtMerge = this.state.stamps
      const merge = mergeSyncedSettings(this.deps.getSettings(), stampsAtMerge, remote)
      const applied: Record<string, string> = {}
      if (Object.keys(merge.apply).length > 0) {
        this.applying = true
        try {
          await this.deps.applySettings(merge.apply)
        } finally {
          this.applying = false
        }
        changedHere = true
        // A window or plugin may write back what it was just given, sanitized its own way. That
        // write is not an edit, so it is checked against what this computer now holds.
        const after = this.deps.getSettings()
        for (const key of Object.keys(merge.apply)) {
          const json = stableJson(after[key])
          if (json !== undefined) {
            applied[key] = json
          }
        }
        this.state = { ...this.state, synced: { ...this.state.synced, ...applied } }
      }
      if (merge.needsUpload) {
        const upload = await uploadSyncedSettings(this.deps.fetch, account.endpoint, token, {
          baseRevision: remote.revision,
          ...merge.merged
        })
        if (upload.status === 'conflict') {
          remote = upload.current
          continue
        }
        remote = upload.document
      }
      // Keep stamps for changes made while this exchange was in flight. A stamp the merge already
      // weighed and set aside (say, for a value this computer can't hold) is dropped, not retried:
      // retrying it would loop forever, a trip to the account each time.
      const stamps = { ...merge.merged.updatedAt }
      for (const [key, stamp] of Object.entries(this.state.stamps)) {
        if (stamp > (stamps[key] ?? 0) && stamp !== stampsAtMerge[key]) {
          stamps[key] = stamp
          this.rerun = true
        }
      }
      const synced: Record<string, string> = {}
      for (const [key, value] of Object.entries(merge.merged.values)) {
        const json = applied[key] ?? stableJson(value)
        if (json !== undefined) {
          synced[key] = json
        }
      }
      this.state = { ...this.state, revision: remote.revision, stamps, synced }
      await this.save()
      return changedHere || merge.needsUpload ? 'updated' : 'in-sync'
    }
    return 'failed'
  }

  /** Writes in order, after the saved state is read, so an older write never lands last. */
  private save(): Promise<void> {
    const snapshot = this.state
    this.saving = this.saving
      .then(() => writeSettingsSyncState(this.deps.statePath, snapshot))
      .catch((error: unknown) => this.deps.log?.('could not save settings sync state', error))
    return this.saving
  }
}

/** Whether a write puts back the value the account already has (older saves used plain JSON). */
function matchesSynced(synced: string | undefined, value: unknown): boolean {
  return synced === stableJson(value) || synced === JSON.stringify(value)
}
