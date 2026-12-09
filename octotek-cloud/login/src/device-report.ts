// What the desktop app says about the computer it runs on (x-octotek-client), for the admin portal.
// Format: `v=<version>; os=<platform>-<arch>; ch=<channel>; label=<url-encoded computer name>`.
import type { DeviceReport } from './admin-supabase'
import { isConnectorMachineId } from './connector-token'
import { isRelayHostId } from './relay-token'

export const CLIENT_REPORT_HEADER = 'x-octotek-client'

const VERSION = /^[0-9A-Za-z.+-]{1,64}$/
const OS = /^[a-z0-9]{1,16}-[a-z0-9_]{1,16}$/
const CHANNEL = /^[a-z0-9-]{1,32}$/

/** Lenient: unknown or malformed fields are dropped, never an error. */
export function parseClientReport(
  header: string | null
): Pick<DeviceReport, 'label' | 'os' | 'appVersion' | 'channel'> {
  const out: Pick<DeviceReport, 'label' | 'os' | 'appVersion' | 'channel'> = {}
  for (const part of (header ?? '').slice(0, 1024).split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    const key = part.slice(0, eq).trim()
    const value = part.slice(eq + 1).trim()
    if (key === 'v' && VERSION.test(value)) out.appVersion = value
    else if (key === 'os' && OS.test(value)) out.os = value
    else if (key === 'ch' && CHANNEL.test(value)) out.channel = value
    else if (key === 'label') {
      try {
        // Control characters are dropped; the portal escapes everything else.
        const label = decodeURIComponent(value)
          .replace(/[\u0000-\u001f\u007f]/g, '')
          .trim()
          .slice(0, 128)
        if (label) out.label = label
      } catch {
        // Not valid percent-encoding: leave the name out.
      }
    }
  }
  return out
}

/** A check-in for this account, or null when the request names no install or relay host. */
export function deviceReport(
  request: Request,
  userId: string,
  deviceKey: string,
  kind: DeviceReport['kind']
): DeviceReport | null {
  const relay = deviceKey.startsWith('relay:')
  if (relay ? !isRelayHostId(deviceKey.slice(6)) : !isConnectorMachineId(deviceKey)) {
    return null
  }
  return {
    userId,
    deviceKey,
    kind,
    // A relay host id is not an install id, so the app's details would label the wrong row.
    ...(relay ? {} : parseClientReport(request.headers.get(CLIENT_REPORT_HEADER)))
  }
}
