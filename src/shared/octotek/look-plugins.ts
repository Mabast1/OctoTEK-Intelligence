// OctoTEK: which plugins the synced look points at, so a computer can offer the ones it lacks.
type LookSettings = {
  pluginAppThemeLight?: string | null
  pluginAppThemeDark?: string | null
  pluginIconTheme?: string | null
  terminalThemeDark?: string | null
  terminalThemeLight?: string | null
}

const LOOK_KEYS = [
  'pluginAppThemeDark',
  'pluginAppThemeLight',
  'pluginIconTheme',
  'terminalThemeDark',
  'terminalThemeLight'
] as const

/** Plugin keys named by `plugin:<pluginKey>/<content>` look choices, in a stable order. */
export function lookPluginKeys(settings: LookSettings): string[] {
  const keys = new Set<string>()
  for (const field of LOOK_KEYS) {
    const value = settings[field]
    if (typeof value !== 'string' || !value.startsWith('plugin:')) {
      continue
    }
    const pluginKey = value.slice('plugin:'.length).split('/')[0]
    if (pluginKey) {
      keys.add(pluginKey)
    }
  }
  return [...keys]
}
