import { app, type IpcMainInvokeEvent } from 'electron'
import type { Store } from '../../persistence/loading-store/store'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import { OCTOTEK_LOGIN_ACTIVE } from '../../../shared/branding/cloud-sign-in'
import { mainSessionFetch } from '../../network/main-session-fetch'
import { getOrcaCloudAuthConfig } from '../../orca-profiles/cloud-auth/profile-cloud-auth-config'
import { OrcaCloudRequestError } from '../../orca-profiles/cloud-auth/profile-cloud-client'
import { runWithFreshOrcaCloudSession } from '../../orca-profiles/cloud-session/profile-cloud-session-refresh'
import { ensureActiveOrcaProfile } from '../../orca-profiles/profile-index-store'
import { getProfileUserDataPath } from '../../orca-profiles/profile-storage-paths'
import { handleSettingsSet } from '../../ipc/settings/settings-set-handler'
import { mainProcessState as state } from '../../startup/main-process-state'
import { SettingsSyncRequestError, settingsSyncEndpoint } from './settings-sync-client'
import { OctotekSettingsSync, type SettingsSyncAccount } from './settings-sync-service'
import { settingsSyncStatePath } from './settings-sync-state'
import { botsRootFolder, localBotHomeFilesystem } from '../../bots/bot-home'
import { colleagueHost } from '../colleague-sync/colleague-host'
import { colleagueSyncEndpoint } from '../colleague-sync/colleague-sync-client'
import { OctotekColleagueSync } from '../colleague-sync/colleague-sync-service'
import { colleagueSyncStatePath } from '../colleague-sync/colleague-sync-state'

let service: OctotekSettingsSync | null = null
let colleagues: OctotekColleagueSync | null = null
const FOCUS_SYNC_MIN_GAP_MS = 60_000
const COLLEAGUE_POLL_MS = 5 * 60_000
const COLLEAGUE_CHANGE_DELAY_MS = 3_000

// Remote values go through the same path as a Settings change, so they are sanitized and their
// side effects (native theme, fonts, terminals) run. No window sent it, so every window refreshes.
const SYNC_EVENT = { sender: { id: -1 } } as unknown as IpcMainInvokeEvent

async function currentAccount(
  endpointFor: (apiBaseUrl: string) => string = settingsSyncEndpoint
): Promise<SettingsSyncAccount | null> {
  // Only OctoTEK's own login service stores settings; never send them to Orca Cloud.
  if (!OCTOTEK_LOGIN_ACTIVE) {
    return null
  }
  const configState = getOrcaCloudAuthConfig()
  if (!configState.configured) {
    return null
  }
  const userDataPath = getProfileUserDataPath()
  const active = ensureActiveOrcaProfile(userDataPath)
  const cloud = active.profile.cloud
  if (!cloud) {
    return null
  }
  const config = configState.config
  return {
    userId: cloud.userId,
    endpoint: endpointFor(config.apiBaseUrl),
    async withAccessToken(operation) {
      const result = await runWithFreshOrcaCloudSession(config, active, userDataPath, (session) =>
        operation(session.accessToken).catch((error: unknown) => {
          // Lets the session refresh once on an expired token, as other cloud calls do.
          if (error instanceof SettingsSyncRequestError && error.statusCode === 401) {
            throw new OrcaCloudRequestError(401)
          }
          throw error
        })
      )
      return result.status === 'ok' ? { value: result.value } : null
    }
  }
}

export function startOctotekSettingsSync(store: Store): void {
  if (service || !OCTOTEK_LOGIN_ACTIVE) {
    return
  }
  service = new OctotekSettingsSync({
    statePath: settingsSyncStatePath(app.getPath('userData')),
    fetch: (url, init) => mainSessionFetch(url, init),
    getSettings: () => store.getSettings() as unknown as Record<string, unknown>,
    applySettings: async (updates) => {
      await handleSettingsSet(
        store,
        state.agentAwakeService ?? undefined,
        SYNC_EVENT,
        updates as Partial<GlobalSettings>
      )
    },
    onSettingsChanged: (listener) =>
      store.onSettingsChanged((updates) => listener(updates as Record<string, unknown>)),
    getAccount: currentAccount,
    log: (message, error) => console.warn(`[octotek-settings-sync] ${message}`, error ?? '')
  })
  service.start()
  startColleagueSync()
  // Picks up changes made on another computer when this one comes back to the front.
  let lastFocusSyncAt = 0
  app.on('browser-window-focus', () => {
    const now = Date.now()
    if (now - lastFocusSyncAt >= FOCUS_SYNC_MIN_GAP_MS) {
      lastFocusSyncAt = now
      void service?.sync()
      void colleagues?.sync()
    }
  })
}

// Colleagues (bots) follow the account too: who they are, how they look, SOUL.md and own skills.
function startColleagueSync(): void {
  const settings = service
  if (colleagues || !settings) {
    return
  }
  const sync = new OctotekColleagueSync({
    statePath: colleagueSyncStatePath(app.getPath('userData')),
    fetch: (url, init) => mainSessionFetch(url, init),
    host: colleagueHost({
      bots: () => state.core.runtime?.bots ?? null,
      botsRoot: () => botsRootFolder(),
      filesystem: localBotHomeFilesystem
    }),
    isEnabled: () => settings.isEnabled(),
    getAccount: () => currentAccount(colleagueSyncEndpoint),
    log: (message, error) => console.warn(`[octotek-colleague-sync] ${message}`, error ?? '')
  })
  colleagues = sync
  // SOUL.md and skill edits don't announce themselves, so a slow poll catches those.
  setInterval(() => void sync.sync(), COLLEAGUE_POLL_MS).unref?.()
  let changeTimer: ReturnType<typeof setTimeout> | null = null
  let unsubscribe: (() => void) | null = null
  const listen = () => {
    const runtime = state.core.runtime
    if (unsubscribe || !runtime) {
      return
    }
    unsubscribe = runtime.onBotsWritten(() => {
      if (changeTimer) {
        clearTimeout(changeTimer)
      }
      changeTimer = setTimeout(() => {
        changeTimer = null
        void sync.sync()
      }, COLLEAGUE_CHANGE_DELAY_MS)
      changeTimer.unref?.()
    })
  }
  listen()
  void sync.sync().finally(listen)
}

/** After sign-in, take on the account's look and colleagues right away instead of at the next check. */
export function requestOctotekSettingsSync(): void {
  void service?.sync()
  void colleagues?.sync()
}

export function getOctotekSettingsSync(): OctotekSettingsSync | null {
  return service
}
