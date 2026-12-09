// OctoTEK: settings a person changed in a window, as opposed to startup or side-effect writes.
const listeners = new Set<(updates: Record<string, unknown>) => void>()

export function onUserSettingsSet(
  listener: (updates: Record<string, unknown>) => void
): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function notifyUserSettingsSet(changed: object): void {
  const updates: Record<string, unknown> = Object.fromEntries(Object.entries(changed))
  for (const listener of listeners) {
    try {
      listener(updates)
    } catch (error) {
      console.warn('[settings] user settings listener failed', error)
    }
  }
}
