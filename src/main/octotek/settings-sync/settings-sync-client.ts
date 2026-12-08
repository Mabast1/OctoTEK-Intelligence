import type { SyncedSettingsDocument } from './settings-sync-merge'

export type SettingsSyncFetch = (url: string, init: RequestInit) => Promise<Response>

export class SettingsSyncRequestError extends Error {
  constructor(readonly statusCode: number) {
    super(`octotek_settings_sync_failed_${statusCode}`)
    this.name = 'SettingsSyncRequestError'
  }
}

export type SettingsUploadResult =
  | { status: 'saved'; document: SyncedSettingsDocument }
  | { status: 'conflict'; current: SyncedSettingsDocument }

const TIMEOUT_MS = 20_000

export function settingsSyncEndpoint(apiBaseUrl: string): string {
  return new URL('/v1/octotek/settings', `${apiBaseUrl}/`).toString()
}

function readDocument(value: unknown): SyncedSettingsDocument {
  const record = (value ?? {}) as Record<string, unknown>
  const values =
    record.values && typeof record.values === 'object' && !Array.isArray(record.values)
      ? (record.values as Record<string, unknown>)
      : {}
  const updatedAt: Record<string, number> = {}
  if (record.updatedAt && typeof record.updatedAt === 'object') {
    for (const [key, stamp] of Object.entries(record.updatedAt as Record<string, unknown>)) {
      if (typeof stamp === 'number' && Number.isFinite(stamp)) {
        updatedAt[key] = stamp
      }
    }
  }
  return {
    revision: typeof record.revision === 'number' ? record.revision : 0,
    values,
    updatedAt
  }
}

export async function downloadSyncedSettings(
  fetchImpl: SettingsSyncFetch,
  endpoint: string,
  accessToken: string
): Promise<SyncedSettingsDocument> {
  const response = await fetchImpl(endpoint, {
    method: 'GET',
    headers: { authorization: `Bearer ${accessToken}` },
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  if (!response.ok) {
    throw new SettingsSyncRequestError(response.status)
  }
  return readDocument(await response.json())
}

export async function uploadSyncedSettings(
  fetchImpl: SettingsSyncFetch,
  endpoint: string,
  accessToken: string,
  upload: {
    baseRevision: number
    values: Record<string, unknown>
    updatedAt: Record<string, number>
  }
): Promise<SettingsUploadResult> {
  const response = await fetchImpl(endpoint, {
    method: 'PUT',
    headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
    body: JSON.stringify(upload),
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  if (response.status === 409) {
    const body = (await response.json()) as { current?: unknown }
    return { status: 'conflict', current: readDocument(body.current) }
  }
  if (!response.ok) {
    throw new SettingsSyncRequestError(response.status)
  }
  return { status: 'saved', document: readDocument(await response.json()) }
}
