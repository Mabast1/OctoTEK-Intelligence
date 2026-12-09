// Dependency-free so lean daemon entries can import it.
export const MAC_TERMINAL_HOST_BUNDLE = 'OctoTEK Agents.app'
export const MAC_TERMINAL_HOST_EXECUTABLE = 'OctoTEK Agents'
// Builds before the OctoTEK rename shipped this name; their daemons may still be running.
export const LEGACY_MAC_TERMINAL_HOST_BUNDLE = 'Orca Agents.app'
const MAC_TERMINAL_HOST_EXEC_SUFFIXES = [
  `/${MAC_TERMINAL_HOST_BUNDLE}/Contents/MacOS/${MAC_TERMINAL_HOST_EXECUTABLE}`,
  '/Orca Agents.app/Contents/MacOS/Orca Agents'
]

/** True when execPath is a terminal host bundle executable, under its current or legacy name. */
export function isMacTerminalHostExecPath(execPath: string): boolean {
  return MAC_TERMINAL_HOST_EXEC_SUFFIXES.some((suffix) => execPath.endsWith(suffix))
}
