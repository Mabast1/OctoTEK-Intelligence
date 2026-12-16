import type { Store } from '../../persistence/loading-store/store'
import { runAfterFirstWindowShown } from '../../startup/main-window/first-window-deferral'

/** OctoTEK: start settings sync once the first window is up, so startup stays fast. */
export function startOctotekSettingsSyncLater(store: Store, fallbackMs: number): void {
  runAfterFirstWindowShown(() => {
    void import('./desktop-settings-sync')
      .then(({ startOctotekSettingsSync }) => startOctotekSettingsSync(store))
      .catch((error: unknown) => console.warn('[octotek] Could not load settings sync:', error))
  }, fallbackMs)
}
