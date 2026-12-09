import type { SettingsSyncFetch } from '../settings-sync/settings-sync-client'
import { SettingsSyncRequestError } from '../settings-sync/settings-sync-client'
import type { RemoteColleague } from './colleague-sync-plan'

export type RemoteColleagueRecord = RemoteColleague & { data: Record<string, unknown> | null }

export type ColleagueUploadResult =
  | { status: 'saved'; colleague: RemoteColleagueRecord }
  | { status: 'stale'; current: RemoteColleagueRecord }

const TIMEOUT_MS = 30_000

export function colleagueSyncEndpoint(apiBaseUrl: string): string {
  return new URL('/v1/octotek/colleagues', `${apiBaseUrl}/`).toString()
}

const SYNC_ID = /^[a-z0-9-]{8,64}$/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function readRecord(record: unknown): RemoteColleagueRecord | null {
  if (!isRecord(record)) {
    return null
  }
  if (typeof record.syncId !== 'string' || !SYNC_ID.test(record.syncId)) {
    return null
  }
  if (typeof record.updatedAt !== 'number' || !Number.isFinite(record.updatedAt)) {
    return null
  }
  const data = isRecord(record.data) ? record.data : null
  return {
    syncId: record.syncId,
    updatedAt: record.updatedAt,
    deleted: record.deleted === true,
    hash: typeof record.hash === 'string' ? record.hash : '',
    data
  }
}

async function request(
  fetchImpl: SettingsSyncFetch,
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<Response> {
  return fetchImpl(url, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      ...(init.body ? { 'content-type': 'application/json' } : {})
    },
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
}

/** Null when the account's service doesn't sync colleagues yet. */
export async function listRemoteColleagues(
  fetchImpl: SettingsSyncFetch,
  endpoint: string,
  token: string
): Promise<RemoteColleague[] | null> {
  const response = await request(fetchImpl, endpoint, token)
  // A login service from before colleague sync.
  if (response.status === 404) {
    return null
  }
  if (!response.ok) {
    throw new SettingsSyncRequestError(response.status)
  }
  const body: unknown = await response.json()
  const list = isRecord(body) && Array.isArray(body.colleagues) ? body.colleagues : []
  return list.flatMap((entry) => {
    const record = readRecord(entry)
    if (!record) {
      return []
    }
    const { data: _data, ...summary } = record
    return [summary]
  })
}

export async function getRemoteColleague(
  fetchImpl: SettingsSyncFetch,
  endpoint: string,
  token: string,
  syncId: string
): Promise<RemoteColleagueRecord | null> {
  const response = await request(fetchImpl, `${endpoint}/${encodeURIComponent(syncId)}`, token)
  if (response.status === 404) {
    return null
  }
  if (!response.ok) {
    throw new SettingsSyncRequestError(response.status)
  }
  return readRecord(await response.json())
}

export async function uploadRemoteColleague(
  fetchImpl: SettingsSyncFetch,
  endpoint: string,
  token: string,
  upload: RemoteColleagueRecord
): Promise<ColleagueUploadResult> {
  const response = await request(
    fetchImpl,
    `${endpoint}/${encodeURIComponent(upload.syncId)}`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({
        updatedAt: upload.updatedAt,
        deleted: upload.deleted,
        hash: upload.hash,
        data: upload.deleted ? null : upload.data
      })
    }
  )
  if (response.status === 409) {
    const body: unknown = await response.json()
    const current = readRecord(isRecord(body) ? body.current : null)
    if (!current) {
      throw new SettingsSyncRequestError(409)
    }
    return { status: 'stale', current }
  }
  if (!response.ok) {
    throw new SettingsSyncRequestError(response.status)
  }
  const saved = readRecord(await response.json())
  if (!saved) {
    throw new SettingsSyncRequestError(502)
  }
  return { status: 'saved', colleague: saved }
}
